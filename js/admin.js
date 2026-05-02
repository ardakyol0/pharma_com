// Admin Panel JavaScript - Firebase Authentication

import { db } from './firebase-config.js';
import {
    getAuth,
    signInWithPopup,
    GoogleAuthProvider,
    onAuthStateChanged,
    signOut
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import {
    collection,
    getDocs,
    doc,
    getDoc
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

// Firebase Auth
const auth = getAuth();
const provider = new GoogleAuthProvider();

// Question titles
const questionTitles = {
    question1: "En iyi staj olanaklarına sahip ilaç firması",
    question2: "Eczacılık öğrencilerinin ve yeni mezun eczacıların en çok çalışmak istediği firma",
    question3: "Stajyerlere en çok sorumluluk veren firma",
    question4: "Öğrencilerle ve yeni mezun eczacılarla iletişimi en samimi olan firma",
    question5: "Çalışma ortamı en destekleyici olan firma",
    question6: "Stajda gerçek iş deneyimi sunan firma",
    question7: "Eğitim, seminer veya içeriklerle eczacı ve öğrencilere katkı sağlayan firma",
    question8: "Stajyer-çalışan ayrımı yapmadan yaklaşan firma"
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    const loginSection = document.getElementById('login-section');
    const adminPanel = document.getElementById('admin-panel');
    const loginBtn = document.getElementById('login-btn');
    const logoutBtn = document.getElementById('logout-btn');
    const exportEmailsBtn = document.getElementById('export-emails-btn');
    const exportAllBtn = document.getElementById('export-all-btn');

    loginBtn?.addEventListener('click', handleLogin);
    logoutBtn?.addEventListener('click', handleLogout);
    exportEmailsBtn?.addEventListener('click', exportEmails);
    exportAllBtn?.addEventListener('click', exportAllData);

    onAuthStateChanged(auth, (user) => {
        if (user) {
            console.log('User logged in:', user.uid);
            loginSection.style.display = 'none';
            adminPanel.style.display = 'block';
            loadData();
        } else {
            loginSection.style.display = 'block';
            adminPanel.style.display = 'none';
        }
    });
});

async function handleLogin() {
    const loginBtn = document.getElementById('login-btn');
    try {
        loginBtn.disabled = true;
        loginBtn.textContent = 'Giriş yapılıyor...';
        await signInWithPopup(auth, provider);
    } catch (error) {
        console.error('Login error:', error);
        alert('Giriş yapılırken bir hata oluştu: ' + error.message);
        loginBtn.disabled = false;
        loginBtn.textContent = 'Google ile Giriş Yap';
    }
}

async function handleLogout() {
    try {
        await signOut(auth);
    } catch (error) {
        console.error('Logout error:', error);
        alert('Çıkış yapılırken bir hata oluştu');
    }
}

async function loadData() {
    try {
        console.log('Loading data from Firestore...');

        const metadataDoc = await getDoc(doc(db, 'metadata', 'system'));
        const metadata = metadataDoc.exists() ? metadataDoc.data() : {};

        document.getElementById('total-votes').textContent = metadata.totalVotes || 0;
        document.getElementById('total-users').textContent = metadata.totalUsers || 0;
        document.getElementById('total-emails').textContent = metadata.totalRaffleParticipants || 0;

        await loadTopFirms();
        await loadQuestionWinners();
        await loadUniversityStats(metadata.universityStats || {});
        await loadEmails();

    } catch (error) {
        console.error('Error loading data:', error);
        alert('Veriler yüklenirken bir hata oluştu: ' + error.message);
    }
}

async function loadTopFirms() {
    const container = document.getElementById('top-firms');
    const firmTotals = {};

    try {
        // Tüm soruların oylarını topla
        for (let i = 1; i <= 8; i++) {
            const questionId = `question${i}`;
            const resultDoc = await getDoc(doc(db, 'results', questionId));

            if (resultDoc.exists()) {
                const data = resultDoc.data();
                const firms = data.firms || {};

                for (const [firm, votes] of Object.entries(firms)) {
                    firmTotals[firm] = (firmTotals[firm] || 0) + votes;
                }
            }
        }

        // Sırala ve top 3'ü al
        const sortedFirms = Object.entries(firmTotals)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3);

        if (sortedFirms.length === 0) {
            container.innerHTML = '<p>Henüz oy yok.</p>';
            return;
        }

        const medals = ['🥇', '🥈', '🥉'];
        const classes = ['gold', 'silver', 'bronze'];

        let html = sortedFirms.map(([firm, votes], index) => `
            <div class="top-firm-item ${classes[index]}">
                <div class="top-firm-medal">${medals[index]}</div>
                <div class="top-firm-info">
                    <div class="top-firm-name">${firm}</div>
                    <div class="top-firm-votes">${votes} toplam oy</div>
                </div>
            </div>
        `).join('');

        container.innerHTML = html;
    } catch (error) {
        console.error('Error loading top firms:', error);
        container.innerHTML = '<p>Yüklenirken hata oluştu: ' + error.message + '</p>';
    }
}

async function loadQuestionWinners() {
    const container = document.getElementById('question-winners');
    let html = '';

    try {
        for (let i = 1; i <= 8; i++) {
            const questionId = `question${i}`;
            const resultDoc = await getDoc(doc(db, 'results', questionId));

            if (resultDoc.exists()) {
                const data = resultDoc.data();
                const firms = data.firms || {};

                let winner = null;
                let maxVotes = 0;

                for (const [firm, votes] of Object.entries(firms)) {
                    if (votes > maxVotes) {
                        maxVotes = votes;
                        winner = firm;
                    }
                }

                if (winner) {
                    html += `
                        <div class="winner-item">
                            <div>
                                <div class="winner-name">${i}. ${questionTitles[questionId]}</div>
                            </div>
                            <div>
                                <div class="winner-name">${winner}</div>
                                <div class="winner-votes">${maxVotes} oy</div>
                            </div>
                        </div>
                    `;
                }
            }
        }

        container.innerHTML = html || '<p>Henüz oy yok.</p>';
    } catch (error) {
        console.error('Error loading question winners:', error);
        container.innerHTML = '<p>Yüklenirken hata oluştu: ' + error.message + '</p>';
    }
}

async function loadUniversityStats(universityStats) {
    const container = document.getElementById('university-stats');

    try {
        console.log('University stats:', universityStats);

        if (!universityStats || Object.keys(universityStats).length === 0) {
            container.innerHTML = '<p>Henüz okul verisi yok.</p>';
            return;
        }

        const sorted = Object.entries(universityStats).sort((a, b) => b[1] - a[1]);
        const totalVotes = sorted.reduce((sum, [_, count]) => sum + count, 0);

        let html = '<table><thead><tr><th>Sıra</th><th>Okul</th><th>Oy Sayısı</th><th>Oran</th></tr></thead><tbody>';

        sorted.forEach(([university, count], index) => {
            const percentage = totalVotes > 0 ? ((count / totalVotes) * 100).toFixed(1) : 0;
            html += `
                <tr>
                    <td>${index + 1}</td>
                    <td>${university}</td>
                    <td>${count}</td>
                    <td>${percentage}%</td>
                </tr>
            `;
        });

        html += '</tbody></table>';
        container.innerHTML = html;
    } catch (error) {
        console.error('Error loading university stats:', error);
        container.innerHTML = '<p>Yüklenirken hata oluştu: ' + error.message + '</p>';
    }
}

async function loadEmails() {
    const container = document.getElementById('email-list');

    try {
        const votesSnapshot = await getDocs(collection(db, 'votes'));
        const emails = new Set();

        votesSnapshot.forEach(doc => {
            const data = doc.data();
            if (data.email) {
                emails.add(data.email);
            }
        });

        if (emails.size === 0) {
            container.innerHTML = '<p>Henüz e-posta adresi yok.</p>';
            return;
        }

        let html = '<table><thead><tr><th>Sıra</th><th>E-posta</th></tr></thead><tbody>';

        Array.from(emails).forEach((email, index) => {
            html += `
                <tr>
                    <td>${index + 1}</td>
                    <td>${email}</td>
                </tr>
            `;
        });

        html += '</tbody></table>';
        container.innerHTML = html;

    } catch (error) {
        console.error('Error loading emails:', error);
        container.innerHTML = '<p>Yüklenirken hata oluştu: ' + error.message + '</p>';
    }
}

async function exportEmails() {
    try {
        const votesSnapshot = await getDocs(collection(db, 'votes'));
        const emails = new Set();

        votesSnapshot.forEach(doc => {
            const data = doc.data();
            if (data.email) {
                emails.add(data.email);
            }
        });

        if (emails.size === 0) {
            alert('Henüz e-posta adresi yok.');
            return;
        }

        const csv = 'E-posta\n' + Array.from(emails).join('\n');

        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `pharmazone_emails_${new Date().toISOString().split('T')[0]}.csv`;
        link.click();

    } catch (error) {
        console.error('Error exporting emails:', error);
        alert('Dışa aktarma sırasında bir hata oluştu.');
    }
}

async function exportAllData() {
    try {
        const votesSnapshot = await getDocs(collection(db, 'votes'));

        if (votesSnapshot.empty) {
            alert('Henüz oy yok.');
            return;
        }

        const headers = [
            'Kullanıcı Adı', 'E-posta', 'Okul',
            'Soru 1', 'Soru 2', 'Soru 3', 'Soru 4',
            'Soru 5', 'Soru 6', 'Soru 7', 'Soru 8',
            'Gönderim Zamanı'
        ];

        const csvRows = [headers.join(',')];

        votesSnapshot.forEach(doc => {
            const data = doc.data();
            const row = [
                data.username || '',
                data.email || '',
                data.university || '',
                data.question1 || '',
                data.question2 || '',
                data.question3 || '',
                data.question4 || '',
                data.question5 || '',
                data.question6 || '',
                data.question7 || '',
                data.question8 || '',
                data.submittedAt?.toDate?.()?.toLocaleString('tr-TR') || ''
            ].map(value => {
                const escaped = String(value).replace(/"/g, '""');
                return escaped.includes(',') ? `"${escaped}"` : escaped;
            });

            csvRows.push(row.join(','));
        });

        const csv = csvRows.join('\n');

        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `pharmazone_tum_veriler_${new Date().toISOString().split('T')[0]}.csv`;
        link.click();

    } catch (error) {
        console.error('Error exporting data:', error);
        alert('Dışa aktarma sırasında bir hata oluştu.');
    }
}
