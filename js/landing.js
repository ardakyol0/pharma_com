// Landing Page Animations and Interactions

document.addEventListener('DOMContentLoaded', () => {
    // Intersection Observer for scroll animations
    const observerOptions = {
        threshold: 0.2,
        rootMargin: '0px 0px -100px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, observerOptions);

    // Observe all sections with fade animation
    const fadeSections = document.querySelectorAll('.section-fade');
    fadeSections.forEach(section => {
        observer.observe(section);
    });

    // Vote button click handler
    const voteButton = document.querySelector('.vote-button');
    if (voteButton) {
        voteButton.addEventListener('click', (e) => {
            e.preventDefault();
            window.location.href = 'vote.html';
        });
    }
});
