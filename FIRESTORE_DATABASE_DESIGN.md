# Firestore Database Yapısı - Pharmazone Voting System

## Database Tasarımı

### 1. Collections (Koleksiyonlar)

#### **users** Collection

Her kullanıcının bilgilerini tutar.

- **Document ID**: `{username}` (kullanıcı adı benzersizdir)
- **Fields**:

  ```javascript
  {
    username: string,           // Kullanıcı adı
    email: string | null,       // E-posta (opsiyonel, çekiliş için)
    hasVoted: boolean,          // Oy kullandı mı?
    votedAt: timestamp | null,  // Oy kullanma zamanı
    createdAt: timestamp,       // Kayıt zamanı
    ipAddress: string | null,   // IP adresi (fraud prevention için)
  }
  ```

#### **votes** Collection

Her oyu detaylı şekilde saklar.

- **Document ID**: Auto-generated
- **Fields**:

  ```javascript
  {
    username: string,           // Oy kullanan kullanıcı
    email: string | null,       // E-posta (çekiliş için)
    question1: string,          // Soru 1 cevabı (firma adı)
    question2: string,          // Soru 2 cevabı
    question3: string,          // Soru 3 cevabı
    question4: string,          // Soru 4 cevabı
    question5: string,          // Soru 5 cevabı
    question6: string,          // Soru 6 cevabı
    question7: string,          // Soru 7 cevabı
    question8: string,          // Soru 8 cevabı
    submittedAt: timestamp,     // Gönderim zamanı
    ipAddress: string | null,   // IP adresi
    userAgent: string | null,   // Tarayıcı bilgisi
  }
  ```

#### **results** Collection

Her soru için firma bazlı oy sayılarını toplar (performans için).

- **Document ID**: `question{1-8}` (question1, question2, vb.)
- **Fields**:

  ```javascript
  {
    totalVotes: number,              // Toplam oy sayısı
    firms: {                         // Firma bazlı oy sayıları
      "Abdi İbrahim": number,
      "Atabay": number,
      "Bayer": number,
      // ... diğer firmalar
    },
    lastUpdated: timestamp,          // Son güncelleme zamanı
  }
  ```

#### **raffle_participants** Collection

Çekilişe katılacak kişiler (email girenleri filtreler).

- **Document ID**: Auto-generated
- **Fields**:

  ```javascript
  {
    username: string,           // Kullanıcı adı
    email: string,              // E-posta
    votedAt: timestamp,         // Oy kullanma zamanı
    isWinner: boolean,          // Kazandı mı?
    selectedAt: timestamp | null, // Kazanma zamanı
  }
  ```

#### **metadata** Collection

Sistem geneli metadata ve ayarlar.

- **Document ID**: `system`
- **Fields**:

  ```javascript
  {
    totalVotes: number,            // Toplam oy sayısı
    totalUsers: number,            // Toplam kullanıcı sayısı
    totalRaffleParticipants: number, // Toplam çekiliş katılımcısı
    votingStartDate: timestamp,    // Oylama başlangıç tarihi
    votingEndDate: timestamp | null, // Oylama bitiş tarihi
    isVotingActive: boolean,       // Oylama aktif mi?
    lastUpdated: timestamp,
  }
  ```

### 2. Indexes (İndeksler)

Firestore Console'dan oluşturulması gerekenler:

- `votes` collection: `submittedAt` (descending) - Son oyları listelemek için
- `raffle_participants` collection: `email` (ascending) - Çekiliş için

### 3. Composite Queries

Cloud Functions ile şunları hesaplayabiliriz:

1. **En çok oy alan firmalar** (Her soru için)
2. **Firma bazlı genel sıralama** (Tüm sorularda toplamda en çok oy alan)
3. **Zaman bazlı istatistikler** (Saatlik, günlük oy sayıları)

## Veri Akışı

### Oy Kullanma İşlemi

1. Kullanıcı adı kontrolü (`users` collection)
2. Transaction ile:
   - `users` dokümanı oluştur/güncelle
   - `votes` dokümanı oluştur
   - Email varsa `raffle_participants` dokümanı oluştur
   - `results` dokümanlarını güncelle (her 8 soru için)
   - `metadata/system` dokümanını güncelle
3. İşlem başarılı ise success ekranı göster

### Sonuçları Okuma

1. `results` collection'dan her soruyu oku
2. Her soru için firmaları oy sayısına göre sırala
3. Genel sıralama için tüm soruları topla

### Çekiliş Yapma

1. `raffle_participants` collection'dan tüm katılımcıları al
2. Random seçim yap
3. Kazananı işaretle (`isWinner: true`)
4. Kazananı döndür

## Güvenlik

- Firestore Rules ile kullanıcılar sadece kendi verilerini okuyabilir
- Admin paneli için Authentication gerekli
- Cloud Functions ile kritik işlemler yapılır (çekiliş, sonuçlar)
- Rate limiting ile spam önlenir
