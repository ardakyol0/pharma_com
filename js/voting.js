// Voting Page Logic and Firebase Integration

import { db, functions } from './firebase-config.js';
import {
    collection,
    doc,
    getDoc
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { httpsCallable } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-functions.js';

// DOM Elements
let usernameInput;
let emailInput;
let usernameForm;
let usernameSection;
let votingSection;
let votingForm;
let submitButton;
let successScreen;
let errorMessage;
let currentUsername = '';
let currentEmail = '';
let currentUniversity = '';

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Get DOM elements
    usernameInput = document.getElementById('username-input');
    emailInput = document.getElementById('email-input');
    const universityInput = document.getElementById('university-input');
    const graduateCheckbox = document.getElementById('graduate-checkbox');
    usernameForm = document.getElementById('username-form');
    usernameSection = document.getElementById('username-section');
    votingSection = document.getElementById('voting-section');
    votingForm = document.getElementById('voting-form');
    submitButton = document.getElementById('submit-vote');
    successScreen = document.getElementById('success-screen');
    errorMessage = document.getElementById('error-message');

    // Mezun checkbox işaretlendiğinde dropdown'ı disable et
    if (graduateCheckbox && universityInput) {
        graduateCheckbox.addEventListener('change', (e) => {
            if (e.target.checked) {
                universityInput.disabled = true;
                universityInput.value = '';
                universityInput.style.opacity = '0.5';
            } else {
                universityInput.disabled = false;
                universityInput.style.opacity = '1';
            }
        });

        // Dropdown'dan okul seçildiğinde checkbox'ı kaldır
        universityInput.addEventListener('change', (e) => {
            if (e.target.value) {
                graduateCheckbox.checked = false;
            }
        });
    }

    // Event listeners
    usernameForm.addEventListener('submit', handleUsernameSubmit);
    votingForm.addEventListener('submit', handleVoteSubmit);

    // Enable/disable submit button based on form completion
    votingForm.addEventListener('change', updateSubmitButton);
});

// Handle username submission
async function handleUsernameSubmit(e) {
    e.preventDefault();

    const username = usernameInput.value.trim();
    const email = emailInput.value.trim();
    const graduateCheckbox = document.getElementById('graduate-checkbox');
    let university = document.getElementById('university-input')?.value || '';

    // Eğer mezun checkbox'ı işaretliyse, university değerini "Mezun" yap
    if (graduateCheckbox && graduateCheckbox.checked) {
        university = 'Mezun';
    }

    // Validation
    if (!username) {
        showError('Lütfen bir kullanıcı adı girin');
        return;
    }

    if (username.length < 3) {
        showError('Kullanıcı adı en az 3 karakter olmalıdır');
        return;
    }

    if (username.length > 20) {
        showError('Kullanıcı adı en fazla 20 karakter olabilir');
        return;
    }

    // Check if username contains only valid characters
    if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
        showError('Kullanıcı adı sadece harf, rakam, alt çizgi ve tire içerebilir');
        return;
    }

    // Email validation (optional, but required for internship raffle)
    if (email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            showError('Lütfen geçerli bir e-posta adresi girin');
            return;
        }
    }

    // Show loading state
    const submitBtn = usernameForm.querySelector('button');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="loading"></span> Kontrol ediliyor...';

    try {
        // Check if username exists and if user has already voted
        const userRef = doc(db, 'users', username);
        const userDoc = await getDoc(userRef);

        if (userDoc.exists()) {
            const userData = userDoc.data();
            if (userData.hasVoted) {
                showError('Bu kullanıcı adı zaten oy kullanmış. Her kullanıcı adı sadece bir kez oy kullanabilir.');
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
                return;
            }
        }

        // Username is valid and hasn't voted
        currentUsername = username;
        currentEmail = email;
        currentUniversity = university;
        hideError();
        showVotingForm();

    } catch (error) {
        console.error('Error checking username:', error);
        showError('Bir hata oluştu. Lütfen tekrar deneyin.');
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

// Handle vote submission
async function handleVoteSubmit(e) {
    e.preventDefault();

    // Get all answers
    const answers = {
        question1: document.querySelector('select[name="question1"]')?.value,
        question2: document.querySelector('select[name="question2"]')?.value,
        question3: document.querySelector('select[name="question3"]')?.value,
        question4: document.querySelector('select[name="question4"]')?.value,
        question5: document.querySelector('select[name="question5"]')?.value,
        question6: document.querySelector('select[name="question6"]')?.value,
        question7: document.querySelector('select[name="question7"]')?.value,
        question8: document.querySelector('select[name="question8"]')?.value,
    };

    // Validate all questions are answered
    if (Object.values(answers).some(answer => !answer)) {
        alert('Lütfen göndermeden önce tüm soruları cevaplayın.');
        return;
    }

    // Show loading state
    submitButton.disabled = true;
    submitButton.innerHTML = '<span class="loading"></span> Gönderiliyor...';

    try {
        // Use Cloud Function to submit vote (güvenli, server-side)
        const submitVote = httpsCallable(functions, 'submitVote');
        const result = await submitVote({
            username: currentUsername,
            email: currentEmail,
            university: currentUniversity,
            answers: answers
        });

        if (!result.data.success) {
            throw new Error('Oy kaydedilemedi');
        }

        // Success!
        showSuccessScreen();

    } catch (error) {
        console.error('Error submitting vote:', error);

        // Kullanıcı dostu hata mesajları
        let errorMessage = 'Oyunuz gönderilirken bir hata oluştu. Lütfen tekrar deneyin.';

        if (error.code === 'already-exists') {
            errorMessage = 'Bu kullanıcı adı zaten oy kullanmış.';
        } else if (error.code === 'invalid-argument') {
            errorMessage = error.message;
        } else if (error.message) {
            errorMessage = error.message;
        }

        alert(errorMessage);
        submitButton.disabled = false;
        submitButton.textContent = 'Oyu Gönder';
    }
}

// Update submit button state based on form completion
function updateSubmitButton() {
    const allAnswered = ['question1', 'question2', 'question3', 'question4', 'question5', 'question6', 'question7', 'question8']
        .every(name => {
            const select = document.querySelector(`select[name="${name}"]`);
            return select && select.value && select.value !== '';
        });

    submitButton.disabled = !allAnswered;

    // Update progress bar
    updateProgressBar();
}

// Update progress bar
function updateProgressBar() {
    const questions = ['question1', 'question2', 'question3', 'question4', 'question5', 'question6', 'question7', 'question8'];
    const answeredCount = questions.filter(name => {
        const select = document.querySelector(`select[name="${name}"]`);
        return select && select.value && select.value !== '';
    }).length;

    const percentage = (answeredCount / questions.length) * 100;
    const progressFill = document.getElementById('progress-fill');
    const progressCount = document.querySelector('.progress-count');

    if (progressFill) {
        progressFill.style.width = percentage + '%';
    }

    if (progressCount) {
        progressCount.textContent = `${answeredCount}/8 Soru`;
    }

    // Mark answered questions
    questions.forEach((name, index) => {
        const select = document.querySelector(`select[name="${name}"]`);
        const card = select?.closest('.question-card');
        if (card && select && select.value) {
            card.classList.add('answered');
        } else if (card) {
            card.classList.remove('answered');
        }
    });
}

// Show voting form
function showVotingForm() {
    usernameSection.style.display = 'none';
    votingSection.classList.add('visible');

    // Display username in header
    const usernameDisplay = document.getElementById('username-display');
    if (usernameDisplay) {
        usernameDisplay.textContent = currentUsername;
    }
}

// Show success screen
function showSuccessScreen() {
    votingSection.style.display = 'none';
    successScreen.classList.add('visible');
}

// Error handling
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('visible');
    usernameInput.classList.add('error');
}

function hideError() {
    errorMessage.classList.remove('visible');
    usernameInput.classList.remove('error');
}

// Add visual feedback for select dropdown selection
document.addEventListener('change', (e) => {
    if (e.target.classList.contains('firm-select')) {
        // Add visual feedback class when a firm is selected
        const questionCard = e.target.closest('.question-card');
        if (questionCard && e.target.value) {
            questionCard.classList.add('answered');
        }
    }
});
