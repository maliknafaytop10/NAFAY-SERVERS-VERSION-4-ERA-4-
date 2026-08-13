/* ==========================================
   ENDLESS NAFAY SERVERS — MAIN SCRIPT
   Core Application Engine & Interactive Controller
   ========================================== */

document.addEventListener('DOMContentLoaded', () => {

    // --- APPLICATION STATE ---
    let state = {
        currentView: 'home',
        selectedCategory: null,
        selectedSubCategory: null,
        selectedDifficulty: 'medium',
        currentQuestions: [],
        currentIndex: 0,
        score: 0,
        correctCount: 0,
        wrongCount: 0,
        streak: 0,
        timer: 15,
        timerInterval: null,
        isAnswered: false,
        lifeline5050Used: false,
        dailyCompleted: false,
        badges: [
            { id: 'beginner', title: 'Quiz Beginner', desc: '10 questions completed', icon: '🥉', unlocked: false, threshold: 10, type: 'completed' },
            { id: 'master', title: 'Quiz Master', desc: '50 correct answers', icon: '🥈', unlocked: false, threshold: 50, type: 'correct' },
            { id: 'king', title: 'Knowledge King', desc: '100 correct answers', icon: '🥇', unlocked: false, threshold: 100, type: 'correct' },
            { id: 'streak7', title: '7 Day Streak', desc: 'Achieve 7 streak in a single session', icon: '🔥', unlocked: false, threshold: 7, type: 'streak' },
            { id: 'brain', title: 'Brain Master', desc: 'Complete Daily Quiz', icon: '🧠', unlocked: false, threshold: 1, type: 'daily' }
        ],
        stats: {
            totalCompleted: parseInt(localStorage.getItem('nafay_total_completed') || '0'),
            totalCorrect: parseInt(localStorage.getItem('nafay_total_correct') || '0'),
            maxStreak: parseInt(localStorage.getItem('nafay_max_streak') || '0')
        }
    };

    // --- DOM ELEMENTS ---
    const welcomeScreen = document.getElementById('welcome-screen');
    const appWrapper = document.getElementById('app-wrapper');
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    
    // Views
    const views = {
        home: document.getElementById('view-home'),
        subcategories: document.getElementById('view-subcategories'),
        difficulty: document.getElementById('view-difficulty'),
        quiz: document.getElementById('view-quiz'),
        result: document.getElementById('view-result'),
        servers: document.getElementById('view-servers'),
        privacy: document.getElementById('view-privacy')
    };

    // Modals
    const signinModal = document.getElementById('signin-modal');
    const hintModal = document.getElementById('hint-modal');

    // --- INITIALIZATION ---
    function init() {
        // Theme Load
        const savedTheme = localStorage.getItem('nafay_theme') || 'dark';
        document.documentElement.setAttribute('data-theme', savedTheme);

        // Visitor counter animation simulation
        setInterval(() => {
            const visitorEl = document.getElementById('visitor-count');
            if (visitorEl) {
                const randomVal = (21.0 + Math.random() * 0.9).toFixed(1) + 'K';
                visitorEl.textContent = randomVal;
            }
        }, 5000);

        renderBadges();
        setupEventListeners();

        // Welcome Screen transition timeout
        setTimeout(() => {
            if (welcomeScreen) welcomeScreen.style.display = 'none';
            if (appWrapper) appWrapper.classList.remove('hidden');
        }, 2200);
    }

    // --- NAVIGATION CONTROLLER ---
    function switchView(viewName) {
        Object.values(views).forEach(v => v.classList.remove('active'));
        if (views[viewName]) {
            views[viewName].classList.add('active');
            state.currentView = viewName;
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }

    // --- EVENT LISTENERS ---
    function setupEventListeners() {
        // Theme Toggle
        themeToggleBtn.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', newTheme);
            localStorage.setItem('nafay_theme', newTheme);
        });

        // Header Nav & Working Buttons
        document.querySelectorAll('#nav-home-btn, [data-action="home"], #btn-home, #back-to-home-btn, #back-from-diff-btn, #back-from-servers-btn, #back-from-privacy-btn').forEach(btn => {
            if (btn) btn.addEventListener('click', () => switchView('home'));
        });

        document.querySelectorAll('#nav-servers-btn, [data-action="servers"], #box-visit-servers').forEach(btn => {
            if (btn) btn.addEventListener('click', () => switchView('servers'));
        });

        document.querySelectorAll('#nav-privacy-btn, [data-action="privacy"]').forEach(btn => {
            if (btn) btn.addEventListener('click', () => switchView('privacy'));
        });

        document.querySelectorAll('#nav-signin-btn, [data-action="signin"]').forEach(btn => {
            if (btn) btn.addEventListener('click', () => signinModal.classList.remove('hidden'));
        });

        document.getElementById('close-modal-btn').addEventListener('click', () => signinModal.classList.add('hidden'));
        document.getElementById('submit-signin-btn').addEventListener('click', () => {
            const username = document.getElementById('signin-username').value.trim();
            if (username) {
                alert(`Welcome back, Agent ${username}! Session authenticated successfully.`);
                signinModal.classList.add('hidden');
            } else {
                alert('Please enter a valid Agent / User ID.');
            }
        });

        // Category Cards Selection
        document.querySelectorAll('.categories-grid .category-card').forEach(card => {
            card.addEventListener('click', () => {
                const cat = card.getAttribute('data-category');
                state.selectedCategory = cat;
                if (cat === 'pakistan') {
                    switchView('subcategories');
                } else {
                    switchView('difficulty');
                }
            });
        });

        // Sub-Category Selection (Pakistan Quiz)
        document.querySelectorAll('.subcategories-grid .category-card').forEach(card => {
            card.addEventListener('click', () => {
                state.selectedSubCategory = card.getAttribute('data-subcategory');
                switchView('difficulty');
            });
        });

        // Difficulty Selection
        document.querySelectorAll('.difficulty-grid .diff-card').forEach(card => {
            card.addEventListener('click', () => {
                state.selectedDifficulty = card.getAttribute('data-difficulty');
                startQuizSession();
            });
        });

        // Daily Quiz Button
        document.getElementById('start-daily-btn').addEventListener('click', () => {
            state.selectedCategory = 'daily';
            state.selectedSubCategory = null;
            state.selectedDifficulty = 'medium';
            startQuizSession();
        });

        // Quiz Lifelines & Controls
        document.getElementById('lifeline-hint-btn').addEventListener('click', triggerHint);
        document.getElementById('lifeline-5050-btn').addEventListener('click', trigger5050);
        document.getElementById('next-question-btn').addEventListener('click', loadNextQuestion);

        // Result Buttons
        document.getElementById('btn-play-again').addEventListener('click', startQuizSession);
        document.getElementById('btn-new-category').addEventListener('click', () => switchView('home'));

        // Hint Modal Close
        document.getElementById('close-hint-btn').addEventListener('click', () => hintModal.classList.add('hidden'));
        document.getElementById('dismiss-hint-btn').addEventListener('click', () => hintModal.classList.add('hidden'));
    }

    // --- QUIZ ENGINE ---
    function startQuizSession() {
        state.score = 0;
        state.correctCount = 0;
        state.wrongCount = 0;
        state.streak = 0;
        state.currentIndex = 0;
        state.lifeline5050Used = false;

        // Fetch questions based on category & difficulty
        state.currentQuestions = generateQuestionPool();
        
        if (state.currentQuestions.length === 0) {
            alert('No questions found for this category.');
            switchView('home');
            return;
        }

        switchView('quiz');
        renderCurrentQuestion();
    }

    function generateQuestionPool() {
        let pool = [];
        if (state.selectedCategory === 'daily') {
            pool = getRandomSubset(window.QUIZ_DATABASE.pkKnowledge, 10);
        } else if (state.selectedCategory === 'random') {
            const all = [
                ...window.QUIZ_DATABASE.pkKnowledge,
                ...window.QUIZ_DATABASE.pkOpinion,
                ...window.QUIZ_DATABASE.aboutYou,
                ...window.QUIZ_DATABASE.funLandAnimals,
                ...window.QUIZ_DATABASE.funLandMovies,
                ...window.QUIZ_DATABASE.funLandFruits,
                ...window.QUIZ_DATABASE.chooseOneYesNo
            ];
            pool = getRandomSubset(all, 15);
        } else if (state.selectedCategory === 'pakistan') {
            if (state.selectedSubCategory === 'pk-knowledge') pool = [...window.QUIZ_DATABASE.pkKnowledge];
            else if (state.selectedSubCategory === 'pk-about-you') pool = [...window.QUIZ_DATABASE.pkOpinion];
            else if (state.selectedSubCategory === 'pk-fun-land') pool = [...window.QUIZ_DATABASE.funLandAnimals, ...window.QUIZ_DATABASE.funLandMovies];
            else if (state.selectedSubCategory === 'pk-random') pool = getRandomSubset([...window.QUIZ_DATABASE.pkKnowledge, ...window.QUIZ_DATABASE.pkOpinion], 15);
            else if (state.selectedSubCategory === 'pk-choose-one') pool = [...window.QUIZ_DATABASE.chooseOneYesNo];
            else pool = [...window.QUIZ_DATABASE.pkKnowledge];
        } else if (state.selectedCategory === 'about-you') {
            pool = [...window.QUIZ_DATABASE.aboutYou];
        } else if (state.selectedCategory === 'fun-land') {
            pool = [...window.QUIZ_DATABASE.funLandAnimals, ...window.QUIZ_DATABASE.funLandMovies, ...window.QUIZ_DATABASE.funLandFruits];
        }
        return shuffleArray(pool);
    }

    function getRandomSubset(arr, count) {
        const shuffled = [...arr].sort(() => 0.5 - Math.random());
        return shuffled.slice(0, count);
    }

    function shuffleArray(arr) {
        return [...arr].sort(() => 0.5 - Math.random());
    }

    function renderCurrentQuestion() {
        if (state.currentIndex >= state.currentQuestions.length) {
            endQuizSession();
            return;
        }

        const q = state.currentQuestions[state.currentIndex];
        state.isAnswered = false;
        document.getElementById('next-question-btn').classList.add('hidden');
        document.getElementById('lifeline-5050-btn').disabled = state.lifeline5050Used;

        // Update Top Bar
        document.getElementById('quiz-counter').textContent = `Question ${state.currentIndex + 1}/${state.currentQuestions.length}`;
        document.getElementById('live-score').textContent = state.score;
        document.getElementById('streak-display').textContent = `🔥 ${state.streak}`;
        
        // Update Progress Bar
        const progressPercent = ((state.currentIndex) / state.currentQuestions.length) * 100;
        document.getElementById('quiz-progress-bar').style.width = `${progressPercent}%`;

        // Tags & Question Text
        document.getElementById('q-category-tag').textContent = q.category || 'QUIZ NODE';
        document.getElementById('q-type-tag').textContent = q.type || 'STANDARD';
        document.getElementById('question-text').textContent = q.question;

        // AI Host Reaction
        updateAiHost('neutral');

        // Render Options
        const optionsContainer = document.getElementById('options-container');
        optionsContainer.innerHTML = '';

        q.options.forEach((opt, idx) => {
            const btn = document.createElement('button');
            btn.className = 'option-btn';
            btn.innerHTML = `<span>${opt}</span> <span class="opt-indicator">➔</span>`;
            btn.addEventListener('click', () => handleAnswerSelection(opt, q, btn));
            optionsContainer.appendChild(btn);
        });

        // Start Timer
        resetTimer();
    }

    function resetTimer() {
        clearInterval(state.timerInterval);
        state.timer = state.selectedDifficulty === 'hard' ? 8 : (state.selectedDifficulty === 'easy' ? 20 : 15);
        document.getElementById('timer-seconds').textContent = state.timer;

        state.timerInterval = setInterval(() => {
            state.timer--;
            document.getElementById('timer-seconds').textContent = state.timer;
            if (state.timer <= 0) {
                clearInterval(state.timerInterval);
                if (!state.isAnswered) {
                    handleTimeOut();
                }
            }
        }, 1000);
    }

    function handleTimeOut() {
        state.isAnswered = true;
        state.wrongCount++;
        state.streak = 0;
        updateAiHost('wrong');
        highlightCorrectAnswer(null);
        document.getElementById('next-question-btn').classList.remove('hidden');
    }

    function handleAnswerSelection(selectedOpt, question, clickedBtn) {
        if (state.isAnswered) return;
        state.isAnswered = true;
        clearInterval(state.timerInterval);

        const isOpinion = question.type === 'opinion' || !question.correct;
        const isCorrect = isOpinion ? true : (selectedOpt.charAt(0) === question.correct);

        // Update stats
        state.stats.totalCompleted++;
        localStorage.setItem('nafay_total_completed', state.stats.totalCompleted);

        if (isCorrect) {
            state.correctCount++;
            state.score += 10;
            state.streak++;
            if (state.streak > state.stats.maxStreak) {
                state.stats.maxStreak = state.streak;
                localStorage.setItem('nafay_max_streak', state.stats.maxStreak);
            }
            state.stats.totalCorrect++;
            localStorage.setItem('nafay_total_correct', state.stats.totalCorrect);

            clickedBtn.classList.add('correct');
            updateAiHost('correct');
        } else {
            state.wrongCount++;
            state.streak = 0;
            clickedBtn.classList.add('wrong');
            highlightCorrectAnswer(question.correct);
            updateAiHost('wrong');
        }

        document.getElementById('live-score').textContent = state.score;
        document.getElementById('streak-display').textContent = `🔥 ${state.streak}`;
        document.getElementById('next-question-btn').classList.remove('hidden');

        checkBadgesUnlock();
    }

    function highlightCorrectAnswer(correctLetter) {
        const optionBtns = document.querySelectorAll('.option-btn');
        optionBtns.forEach(btn => {
            if (correctLetter && btn.textContent.trim().startsWith(correctLetter)) {
                btn.classList.add('correct');
            } else if (!btn.classList.contains('wrong')) {
                btn.style.opacity = '0.6';
            }
        });
    }

    function loadNextQuestion() {
        state.currentIndex++;
        renderCurrentQuestion();
    }

    // --- LIFELINES ---
    function triggerHint() {
        const q = state.currentQuestions[state.currentIndex];
        const hintText = document.getElementById('hint-text-content');
        if (q.type === 'opinion') {
            hintText.textContent = "This is a personal opinion query. Select any preference that matches your vibe!";
        } else {
            hintText.textContent = `AI Analytical Hint: Pay close attention to standard parameters. The correct option begins with letter [ ${q.correct} ].`;
        }
        hintModal.classList.remove('hidden');
    }

    function trigger5050() {
        if (state.lifeline5050Used || state.isAnswered) return;
        state.lifeline5050Used = true;
        document.getElementById('lifeline-5050-btn').disabled = true;

        const q = state.currentQuestions[state.currentIndex];
        if (q.type === 'opinion') {
            alert('50/50 lifeline is not applicable for opinion-based preference queries.');
            return;
        }

        const optionBtns = Array.from(document.querySelectorAll('.option-btn'));
        let removedCount = 0;

        optionBtns.forEach(btn => {
            const optLetter = btn.textContent.trim().charAt(0);
            if (optLetter !== q.correct && removedCount < 2) {
                btn.style.display = 'none';
                removedCount++;
            }
        });
    }

    // --- AI HOST REACTIONS ---
    function updateAiHost(mode) {
        const hostText = document.getElementById('ai-host-text');
        const reactions = {
            neutral: ["Ready bro?", "Let's test your IQ 🧠", "Focus on the timer!"],
            correct: ["LESSSGOOO 🔥🔥", "Clean answer! 😎", "Nailed it perfectly!"],
            wrong: ["Bhai... confidence 100%, answer 0% 💀", "Oops! Better luck next time.", "Ye answer kis universe se aya? 😂"]
        };
        const list = reactions[mode] || reactions.neutral;
        hostText.textContent = list[Math.floor(Math.random() * list.length)];
    }

    // --- RESULT & BADGES ---
    function endQuizSession() {
        switchView('result');
        const totalQs = state.currentQuestions.length;
        const accuracy = Math.round((state.correctCount / totalQs) * 100) || 0;

        document.getElementById('res-score').textContent = `${state.score} pts`;
        document.getElementById('res-correct').textContent = state.correctCount;
        document.getElementById('res-wrong').textContent = state.wrongCount;
        document.getElementById('res-accuracy').textContent = `${accuracy}%`;
        document.getElementById('res-streak').textContent = state.streak;
        document.getElementById('res-difficulty').textContent = state.selectedDifficulty.toUpperCase();
        document.getElementById('res-category').textContent = state.selectedCategory.toUpperCase();
        document.getElementById('result-host-remark').textContent = accuracy >= 80 ? "Aaj tumne mujhe impress kar diya. 🌟" : "Good effort! Keep practicing on Nafay servers.";

        if (state.selectedCategory === 'daily') {
            state.dailyCompleted = true;
            localStorage.setItem('nafay_daily_done', 'true');
        }

        checkBadgesUnlock();
        renderBadges();
    }

    function checkBadgesUnlock() {
        state.badges.forEach(b => {
            if (b.type === 'completed' && state.stats.totalCompleted >= b.threshold) b.unlocked = true;
            if (b.type === 'correct' && state.stats.totalCorrect >= b.threshold) b.unlocked = true;
            if (b.type === 'streak' && state.stats.maxStreak >= b.threshold) b.unlocked = true;
            if (b.type === 'daily' && state.dailyCompleted) b.unlocked = true;
        });
    }

    function renderBadges() {
        const container = document.getElementById('badges-container');
        if (!container) return;
        container.innerHTML = '';

        state.badges.forEach(b => {
            const card = document.createElement('div');
            card.className = `badge-card glow-card ${b.unlocked ? 'unlocked' : ''}`;
            card.innerHTML = `
                <div class="badge-icon">${b.icon}</div>
                <h4>${b.title}</h4>
                <p>${b.desc}</p>
            `;
            container.appendChild(card);
        });
    }

    // Run Initialization
    init();
});
