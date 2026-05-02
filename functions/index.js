/**
 * Firebase Cloud Functions for Pharmazone Voting System
 * 
 * Bu dosya şu işlevleri sağlar:
 * 1. submitVote: Oy kaydetme (güvenli, server-side)
 * 2. calculateResults: Sonuçları hesaplama
 * 3. selectRaffleWinner: Çekiliş yapma
 * 4. getStatistics: İstatistikler
 */

const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { setGlobalOptions } = require('firebase-functions/v2');
const admin = require('firebase-admin');

setGlobalOptions({ region: 'europe-west3' });

admin.initializeApp();
const db = admin.firestore();

// Firma listesi (vote.html ile senkron olmalı)
const FIRMS = [
    "Abdi İbrahim",
    "Ali Raif",
    "AstraZeneca",
    "Atabay",
    "Bayer",
    "Berko İlaç",
    "Bilim İlaç",
    "Biota Laboratuvarları (Bioxcin, Bioder, ...)",
    "Boehringer Ingelheim",
    "Caudalie",
    "Cosmed",
    "Deva Holding",
    "Dermotek",
    "Eczacıbaşı İlaç Pazarlama",
    "GSK (GlaxoSmithKline, ...)",
    "Johnson & Johnson",
    "Kampotu İlaç",
    "Laboratoires Expanscience (Mustela, ...)",
    "L'Oréal Türkiye (La Roche-Posay, CeraVe, Vichy, ...)",
    "Menarini",
    "MSD",
    "NAOS Türkiye (Bioderma, Institut Esthederm, ...)",
    "Neutec İlaç",
    "Nobel İlaç",
    "Novartis",
    "Orzaks İlaç",
    "Perrigo Türkiye (Sebamed, Bio-Oil, ...)",
    "Pfizer",
    "Pierre Fabre Türkiye (Avène, Ducray, ...)",
    "Roche İlaç",
    "Sanofi",
    "Sanovel",
    "Santa Farma",
    "Solgar Türkiye",
    "Tab İlaç",
    "Takeda",
    "UCB",
    "Viatris",
    "World Medicine",
    "Zade Vital"
];

/**
 * HTTPS Callable Function: Oy kaydetme
 * Client-side'dan çağrılır, güvenli bir şekilde oy kaydeder
 */
exports.submitVote = onCall(async (request) => {
    try {
        const { username, email, university, answers } = request.data;

        // IP ve User Agent bilgilerini al
        const ip = request.rawRequest?.ip || null;
        const userAgent = request.rawRequest?.headers?.['user-agent'] || null;

        // Validasyon
        if (!username || typeof username !== 'string') {
            throw new HttpsError('invalid-argument', 'Geçersiz kullanıcı adı');
        }

        if (username.length < 3 || username.length > 20) {
            throw new HttpsError('invalid-argument', 'Kullanıcı adı 3-20 karakter olmalıdır');
        }

        if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
            throw new HttpsError('invalid-argument', 'Geçersiz kullanıcı adı formatı');
        }

        if (email && typeof email === 'string') {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                throw new HttpsError('invalid-argument', 'Geçersiz e-posta adresi');
            }
        }

        // Tüm soruların cevaplanmış olduğunu kontrol et
        for (let i = 1; i <= 8; i++) {
            const answer = answers[`question${i}`];
            if (!answer || !FIRMS.includes(answer)) {
                throw new HttpsError(
                    'invalid-argument',
                    `Geçersiz cevap: Soru ${i}`
                );
            }
        }

        // Transaction ile oy kaydetme
        const result = await db.runTransaction(async (transaction) => {
            const userRef = db.collection('users').doc(username);

            // 🔥 ÖNEMLİ: TÜM READ'LER ÖNCE YAPILMALI
            const userDoc = await transaction.get(userRef);

            // Her soru için result doc'ları oku
            const resultDocs = {};
            for (let i = 1; i <= 8; i++) {
                const questionId = `question${i}`;
                const resultRef = db.collection('results').doc(questionId);
                resultDocs[questionId] = await transaction.get(resultRef);
            }

            // Metadata doc oku
            const metadataRef = db.collection('metadata').doc('system');
            const metadataDoc = await transaction.get(metadataRef);

            // Kullanıcı zaten oy kullanmış mı kontrol et
            if (userDoc.exists && userDoc.data().hasVoted) {
                throw new HttpsError(
                    'already-exists',
                    'Bu kullanıcı adı zaten oy kullanmış'
                );
            }

            const now = admin.firestore.FieldValue.serverTimestamp();

            // 🔥 ARTIK WRITE'LAR BAŞLAYABİLİR

            // 1. User dokümanı oluştur/güncelle
            transaction.set(userRef, {
                username: username,
                email: email || null,
                university: university || null,
                hasVoted: true,
                votedAt: now,
                createdAt: userDoc.exists ? userDoc.data().createdAt : now,
                ipAddress: ip
            });

            // 2. Vote dokümanı oluştur
            const voteRef = db.collection('votes').doc();
            transaction.set(voteRef, {
                username: username,
                email: email || null,
                university: university || null,
                question1: answers.question1,
                question2: answers.question2,
                question3: answers.question3,
                question4: answers.question4,
                question5: answers.question5,
                question6: answers.question6,
                question7: answers.question7,
                question8: answers.question8,
                submittedAt: now,
                ipAddress: ip,
                userAgent: userAgent
            });

            // 3. Email varsa raffle_participants'a ekle
            if (email) {
                const raffleRef = db.collection('raffle_participants').doc();
                transaction.set(raffleRef, {
                    username: username,
                    email: email,
                    votedAt: now,
                    isWinner: false,
                    selectedAt: null,
                });
            }

            // 4. Her soru için results güncelle
            for (let i = 1; i <= 8; i++) {
                const questionId = `question${i}`;
                const resultRef = db.collection('results').doc(questionId);
                const resultDoc = resultDocs[questionId];

                const firmAnswer = answers[questionId];
                const currentData = resultDoc.exists ? resultDoc.data() : {
                    totalVotes: 0,
                    firms: Object.fromEntries(FIRMS.map(f => [f, 0])),
                    lastUpdated: now
                };

                // Firma oy sayısını artır
                currentData.firms[firmAnswer] = (currentData.firms[firmAnswer] || 0) + 1;
                currentData.totalVotes = (currentData.totalVotes || 0) + 1;
                currentData.lastUpdated = now;

                transaction.set(resultRef, currentData, { merge: true });
            }

            // 5. Metadata güncelle
            const metadataData = metadataDoc.exists ? metadataDoc.data() : {
                totalVotes: 0,
                totalUsers: 0,
                totalRaffleParticipants: 0,
                universityStats: {},
                votingStartDate: now,
                isVotingActive: true,
            };

            metadataData.totalVotes = (metadataData.totalVotes || 0) + 1;
            metadataData.totalUsers = (metadataData.totalUsers || 0) + 1;
            if (email) {
                metadataData.totalRaffleParticipants = (metadataData.totalRaffleParticipants || 0) + 1;
            }

            // Okul istatistiklerini güncelle
            if (university) {
                if (!metadataData.universityStats) {
                    metadataData.universityStats = {};
                }
                metadataData.universityStats[university] = (metadataData.universityStats[university] || 0) + 1;
            }

            metadataData.lastUpdated = now;

            transaction.set(metadataRef, metadataData, { merge: true });

            return { success: true, voteId: voteRef.id };
        });

        return result;

    } catch (error) {
        console.error('Error submitting vote:', error);

        if (error instanceof HttpsError) {
            throw error;
        }

        throw new HttpsError('internal', 'Oy kaydedilirken bir hata oluştu');
    }
});

/**
 * HTTPS Callable Function: Sonuçları hesaplama
 * Tüm soruların sonuçlarını döndürür
 */
exports.getResults = onCall(async (request) => {
    const data = request.data;
    try {
        const results = {};

        // Her soru için sonuçları al
        for (let i = 1; i <= 8; i++) {
            const questionId = `question${i}`;
            const resultDoc = await db.collection('results').doc(questionId).get();

            if (resultDoc.exists) {
                const data = resultDoc.data();

                // Firmaları oy sayısına göre sırala
                const sortedFirms = Object.entries(data.firms || {})
                    .sort((a, b) => b[1] - a[1])
                    .map(([firm, votes]) => ({ firm, votes }));

                results[questionId] = {
                    totalVotes: data.totalVotes || 0,
                    firms: sortedFirms,
                    winner: sortedFirms[0] || null,
                };
            } else {
                results[questionId] = {
                    totalVotes: 0,
                    firms: [],
                    winner: null,
                };
            }
        }

        // Genel sıralama - tüm sorularda en çok oy alan firmalar
        const overallScores = {};
        FIRMS.forEach(firm => {
            overallScores[firm] = 0;
        });

        for (let i = 1; i <= 8; i++) {
            const questionId = `question${i}`;
            if (results[questionId]) {
                results[questionId].firms.forEach(({ firm, votes }) => {
                    overallScores[firm] = (overallScores[firm] || 0) + votes;
                });
            }
        }

        const overallRanking = Object.entries(overallScores)
            .sort((a, b) => b[1] - a[1])
            .map(([firm, totalVotes]) => ({ firm, totalVotes }));

        // Metadata
        const metadataDoc = await db.collection('metadata').doc('system').get();
        const metadata = metadataDoc.exists ? metadataDoc.data() : {};

        return {
            questionResults: results,
            overallRanking: overallRanking,
            metadata: {
                totalVotes: metadata.totalVotes || 0,
                totalUsers: metadata.totalUsers || 0,
                totalRaffleParticipants: metadata.totalRaffleParticipants || 0,
            }
        };

    } catch (error) {
        console.error('Error getting results:', error);
        throw new HttpsError('internal', 'Sonuçlar alınırken bir hata oluştu');
    }
});

/**
 * HTTPS Callable Function: Çekiliş yapma (Sadece admin)
 * Random bir kazanan seçer
 */
exports.selectRaffleWinner = onCall(async (request) => {
    try {
        // Auth kontrolü - sadece authenticated kullanıcılar
        if (!request.auth) {
            throw new HttpsError(
                'unauthenticated',
                'Bu işlem için oturum açmanız gerekiyor'
            );
        }

        // Admin kontrolü
        const adminDoc = await db.collection('admins').doc(request.auth.uid).get();
        if (!adminDoc.exists || !adminDoc.data().isAdmin) {
            throw new HttpsError(
                'permission-denied',
                'Bu işlem için admin yetkisi gerekiyor'
            );
        }

        // Tüm çekiliş katılımcılarını al
        const participantsSnapshot = await db.collection('raffle_participants')
            .where('isWinner', '==', false)
            .get();

        if (participantsSnapshot.empty) {
            throw new HttpsError(
                'not-found',
                'Çekilişe katılan kimse yok'
            );
        }

        // Random bir katılımcı seç
        const participants = participantsSnapshot.docs;
        const randomIndex = Math.floor(Math.random() * participants.length);
        const winnerDoc = participants[randomIndex];
        const winnerData = winnerDoc.data();

        // Kazananı işaretle
        await winnerDoc.ref.update({
            isWinner: true,
            selectedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        return {
            success: true,
            winner: {
                username: winnerData.username,
                email: winnerData.email,
                votedAt: winnerData.votedAt,
            },
            totalParticipants: participants.length,
        };

    } catch (error) {
        console.error('Error selecting raffle winner:', error);

        if (error instanceof HttpsError) {
            throw error;
        }

        throw new HttpsError('internal', 'Çekiliş yapılırken bir hata oluştu');
    }
});

/**
 * HTTPS Callable Function: İstatistikler (Sadece admin)
 * Detaylı istatistikler döndürür
 */
exports.getStatistics = onCall(async (request) => {
    try {
        // Auth kontrolü
        if (!request.auth) {
            throw new HttpsError(
                'unauthenticated',
                'Bu işlem için oturum açmanız gerekiyor'
            );
        }

        // Admin kontrolü
        const adminDoc = await db.collection('admins').doc(request.auth.uid).get();
        if (!adminDoc.exists || !adminDoc.data().isAdmin) {
            throw new HttpsError(
                'permission-denied',
                'Bu işlem için admin yetkisi gerekiyor'
            );
        }

        // Metadata
        const metadataDoc = await db.collection('metadata').doc('system').get();
        const metadata = metadataDoc.exists ? metadataDoc.data() : {};

        // Son 24 saatteki oylar
        const oneDayAgo = new Date();
        oneDayAgo.setDate(oneDayAgo.getDate() - 1);

        const recentVotesSnapshot = await db.collection('votes')
            .where('submittedAt', '>=', admin.firestore.Timestamp.fromDate(oneDayAgo))
            .get();

        // Çekiliş kazananları
        const winnersSnapshot = await db.collection('raffle_participants')
            .where('isWinner', '==', true)
            .get();

        const winners = winnersSnapshot.docs.map(doc => ({
            username: doc.data().username,
            email: doc.data().email,
            selectedAt: doc.data().selectedAt,
        }));

        // Okul istatistiklerini sırala
        const universityStats = metadata.universityStats || {};
        const sortedUniversities = Object.entries(universityStats)
            .sort((a, b) => b[1] - a[1])
            .map(([university, voteCount]) => ({ university, voteCount }));

        return {
            metadata: {
                totalVotes: metadata.totalVotes || 0,
                totalUsers: metadata.totalUsers || 0,
                totalRaffleParticipants: metadata.totalRaffleParticipants || 0,
                votingStartDate: metadata.votingStartDate,
                isVotingActive: metadata.isVotingActive || false,
            },
            recentActivity: {
                votesLast24Hours: recentVotesSnapshot.size,
            },
            raffle: {
                totalWinners: winners.length,
                winners: winners,
            },
            universities: {
                totalUniversities: sortedUniversities.length,
                stats: sortedUniversities,
            }
        };

    } catch (error) {
        console.error('Error getting statistics:', error);

        if (error instanceof HttpsError) {
            throw error;
        }

        throw new HttpsError('internal', 'İstatistikler alınırken bir hata oluştu');
    }
});

/**
 * HTTPS Callable Function: Tüm oyları dışa aktar (Sadece admin)
 * CSV formatında tüm oyları döndürür
 */
exports.exportVotes = onCall(async (request) => {
    try {
        // Auth kontrolü
        if (!request.auth) {
            throw new HttpsError(
                'unauthenticated',
                'Bu işlem için oturum açmanız gerekiyor'
            );
        }

        // Admin kontrolü
        const adminDoc = await db.collection('admins').doc(request.auth.uid).get();
        if (!adminDoc.exists || !adminDoc.data().isAdmin) {
            throw new HttpsError(
                'permission-denied',
                'Bu işlem için admin yetkisi gerekiyor'
            );
        }

        // Tüm oyları al
        const votesSnapshot = await db.collection('votes')
            .orderBy('submittedAt', 'desc')
            .get();

        const votes = votesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            submittedAt: doc.data().submittedAt?.toDate()?.toISOString() || null,
        }));

        return {
            success: true,
            votes: votes,
            totalCount: votes.length,
        };

    } catch (error) {
        console.error('Error exporting votes:', error);

        if (error instanceof HttpsError) {
            throw error;
        }

        throw new HttpsError('internal', 'Oylar dışa aktarılırken bir hata oluştu');
    }
});
