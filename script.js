class NeonBrickBreaker {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.overlay = document.getElementById('gameOverlay');
        
        // Game state
        this.gameState = 'menu'; // menu, playing, paused, gameOver, levelComplete
        this.score = 0;
        this.level = 1;
        this.lives = 3;

        // High scores
        this.highScores = this.loadHighScores();
        
        // Game objects
        this.paddle = {
            x: this.canvas.width / 2 - 60,
            y: this.canvas.height - 30,
            width: 120,
            height: 15,
            speed: 8
        };
        
        this.ball = {
            x: this.canvas.width / 2,
            y: this.canvas.height / 2,
            radius: 8,
            dx: 4,
            dy: -4,
            speed: 4,
            trail: []
        };
        
        this.bricks = [];
        this.particles = [];
        this.powerUps = [];
        
        // Visual effects
        this.screenShake = 0;
        this.glowIntensity = 0;
        
        // Input handling
        this.keys = {};
        this.mouseX = 0;
        this.touchX = 0;
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.createBricks();
        this.createBackgroundParticles();
        this.showMainMenu();
        this.gameLoop();
    }
    
    setupEventListeners() {
        // Keyboard events
        document.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
            if (e.code === 'Space') {
                e.preventDefault();
                this.handleSpaceKey();
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
        
        // Mouse events
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
        });
        
        // Touch events
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            const rect = this.canvas.getBoundingClientRect();
            this.touchX = e.touches[0].clientX - rect.left;
        });
        
        // Button events
        document.getElementById('startButton').addEventListener('click', () => {
            this.startGame();
        });

        document.getElementById('restartButton').addEventListener('click', () => {
            this.resetGame();
        });

        document.getElementById('resetScoresButton').addEventListener('click', () => {
            this.resetHighScores();
        });

        document.getElementById('quitButton').addEventListener('click', () => {
            this.quitToMenu();
        });
    }
    
    createBricks() {
        this.bricks = [];
        const rows = 6;
        const cols = 10;
        const brickWidth = 70;
        const brickHeight = 25;
        const padding = 5;
        const offsetX = (this.canvas.width - (cols * (brickWidth + padding) - padding)) / 2;
        const offsetY = 60;
        
        const colors = ['#ff0080', '#ff8000', '#ffff00', '#80ff00', '#00ff80', '#0080ff'];
        
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                this.bricks.push({
                    x: offsetX + col * (brickWidth + padding),
                    y: offsetY + row * (brickHeight + padding),
                    width: brickWidth,
                    height: brickHeight,
                    color: colors[row],
                    health: 1,
                    glow: 0
                });
            }
        }
    }
    
    createBackgroundParticles() {
        const particleContainer = document.getElementById('particles');
        
        setInterval(() => {
            if (particleContainer.children.length < 20) {
                const particle = document.createElement('div');
                particle.className = 'particle';
                particle.style.left = Math.random() * 100 + '%';
                particle.style.animationDelay = Math.random() * 3 + 's';
                particle.style.animationDuration = (3 + Math.random() * 2) + 's';
                
                const colors = ['#00ffff', '#ff00ff', '#00ff00', '#ffff00'];
                particle.style.background = colors[Math.floor(Math.random() * colors.length)];
                particle.style.boxShadow = `0 0 5px ${particle.style.background}`;
                
                particleContainer.appendChild(particle);
                
                setTimeout(() => {
                    if (particle.parentNode) {
                        particle.parentNode.removeChild(particle);
                    }
                }, 5000);
            }
        }, 200);
    }

    // High Score Management
    loadHighScores() {
        const saved = localStorage.getItem('neonBreakerHighScores');
        return saved ? JSON.parse(saved) : [];
    }

    saveHighScores() {
        localStorage.setItem('neonBreakerHighScores', JSON.stringify(this.highScores));
    }

    addHighScore(score) {
        const newScore = {
            score: score,
            date: new Date().toLocaleDateString(),
            level: this.level
        };

        this.highScores.push(newScore);
        this.highScores.sort((a, b) => b.score - a.score);
        this.highScores = this.highScores.slice(0, 5); // Keep only top 5
        this.saveHighScores();
    }

    resetHighScores() {
        if (confirm('Are you sure you want to reset all high scores?')) {
            this.highScores = [];
            this.saveHighScores();
            this.displayHighScores();
        }
    }

    displayHighScores() {
        const container = document.getElementById('highScoresList');

        if (this.highScores.length === 0) {
            container.innerHTML = '<div class="no-scores">No high scores yet!</div>';
            return;
        }

        container.innerHTML = this.highScores.map((score, index) => `
            <div class="score-entry">
                <span class="score-rank">#${index + 1}</span>
                <span class="score-value">${score.score.toLocaleString()}</span>
                <span class="score-date">${score.date}</span>
            </div>
        `).join('');
    }

    // Menu Management
    showMainMenu() {
        this.gameState = 'menu';
        this.displayHighScores();
        this.showOverlay('NEON BREAKER', 'Choose your action below');

        // Show menu buttons
        document.getElementById('startButton').style.display = 'inline-block';
        document.getElementById('resetScoresButton').style.display = 'inline-block';
        document.getElementById('restartButton').style.display = 'none';
        document.getElementById('quitButton').style.display = 'none';
        document.getElementById('highScoresSection').style.display = 'block';
    }

    quitToMenu() {
        this.showMainMenu();
    }
    
    handleSpaceKey() {
        if (this.gameState === 'menu') {
            this.startGame();
        } else if (this.gameState === 'playing') {
            this.gameState = 'paused';
            this.showOverlay('PAUSED', 'Press SPACE to resume');
        } else if (this.gameState === 'paused') {
            this.gameState = 'playing';
            this.hideOverlay();
        } else if (this.gameState === 'gameOver') {
            this.resetGame();
        } else if (this.gameState === 'levelComplete') {
            this.gameState = 'playing';
            this.hideOverlay();
        }
    }
    
    startGame() {
        this.gameState = 'playing';
        this.hideOverlay();
        this.resetBall();
    }
    
    resetGame() {
        this.score = 0;
        this.level = 1;
        this.lives = 3;
        this.gameState = 'playing';
        this.createBricks();
        this.resetBall();
        this.hideOverlay();
        this.updateUI();
    }
    
    resetBall() {
        this.ball.x = this.canvas.width / 2;
        this.ball.y = this.canvas.height / 2;
        this.ball.dx = (Math.random() > 0.5 ? 1 : -1) * this.ball.speed;
        this.ball.dy = -this.ball.speed;
        this.ball.trail = [];
    }
    
    showOverlay(title, message) {
        document.getElementById('overlayTitle').textContent = title;
        document.getElementById('overlayMessage').textContent = message;

        if (this.gameState === 'gameOver') {
            // Check if this is a high score
            const isHighScore = this.highScores.length < 5 || this.score > this.highScores[this.highScores.length - 1].score;
            if (isHighScore) {
                this.addHighScore(this.score);
                document.getElementById('overlayMessage').textContent = `🎉 NEW HIGH SCORE! 🎉\nFinal Score: ${this.score.toLocaleString()}`;
            }

            this.displayHighScores();
            document.getElementById('startButton').style.display = 'none';
            document.getElementById('resetScoresButton').style.display = 'none';
            document.getElementById('restartButton').style.display = 'inline-block';
            document.getElementById('quitButton').style.display = 'inline-block';
            document.getElementById('highScoresSection').style.display = 'block';
        } else if (this.gameState === 'menu') {
            document.getElementById('startButton').style.display = 'inline-block';
            document.getElementById('resetScoresButton').style.display = 'inline-block';
            document.getElementById('restartButton').style.display = 'none';
            document.getElementById('quitButton').style.display = 'none';
            document.getElementById('highScoresSection').style.display = 'block';
        } else {
            document.getElementById('startButton').style.display = 'inline-block';
            document.getElementById('resetScoresButton').style.display = 'none';
            document.getElementById('restartButton').style.display = 'none';
            document.getElementById('quitButton').style.display = 'none';
            document.getElementById('highScoresSection').style.display = 'none';
        }

        this.overlay.style.display = 'flex';
    }
    
    hideOverlay() {
        this.overlay.style.display = 'none';
    }
    
    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('level').textContent = this.level;
        document.getElementById('lives').textContent = this.lives;
    }
    
    update() {
        if (this.gameState !== 'playing') return;
        
        this.updatePaddle();
        this.updateBall();
        this.updateParticles();
        this.updateEffects();
        this.checkCollisions();
        this.checkGameState();
    }
    
    updatePaddle() {
        // Mouse/touch control
        let targetX = this.mouseX || this.touchX;
        if (targetX) {
            this.paddle.x = targetX - this.paddle.width / 2;
        }
        
        // Keyboard control
        if (this.keys['ArrowLeft'] || this.keys['KeyA']) {
            this.paddle.x -= this.paddle.speed;
        }
        if (this.keys['ArrowRight'] || this.keys['KeyD']) {
            this.paddle.x += this.paddle.speed;
        }
        
        // Keep paddle in bounds
        this.paddle.x = Math.max(0, Math.min(this.canvas.width - this.paddle.width, this.paddle.x));
    }
    
    updateBall() {
        // Add to trail
        this.ball.trail.push({ x: this.ball.x, y: this.ball.y });
        if (this.ball.trail.length > 10) {
            this.ball.trail.shift();
        }
        
        // Move ball
        this.ball.x += this.ball.dx;
        this.ball.y += this.ball.dy;
        
        // Wall collisions
        if (this.ball.x <= this.ball.radius || this.ball.x >= this.canvas.width - this.ball.radius) {
            this.ball.dx = -this.ball.dx;
            this.createImpactParticles(this.ball.x, this.ball.y, '#00ffff');
        }
        
        if (this.ball.y <= this.ball.radius) {
            this.ball.dy = -this.ball.dy;
            this.createImpactParticles(this.ball.x, this.ball.y, '#00ffff');
        }
        
        // Bottom boundary (lose life)
        if (this.ball.y > this.canvas.height) {
            this.lives--;
            this.updateUI();
            
            if (this.lives > 0) {
                this.resetBall();
                this.screenShake = 10;
            } else {
                this.gameState = 'gameOver';
                this.showOverlay('GAME OVER', `Final Score: ${this.score.toLocaleString()}`);
            }
        }
    }
    
    updateParticles() {
        this.particles = this.particles.filter(particle => {
            particle.x += particle.dx;
            particle.y += particle.dy;
            particle.life--;
            particle.alpha = particle.life / particle.maxLife;
            return particle.life > 0;
        });
    }
    
    updateEffects() {
        if (this.screenShake > 0) {
            this.screenShake--;
        }

        this.glowIntensity = Math.sin(Date.now() * 0.005) * 0.5 + 0.5;
    }

    checkCollisions() {
        // Paddle collision
        if (this.ball.y + this.ball.radius >= this.paddle.y &&
            this.ball.x >= this.paddle.x &&
            this.ball.x <= this.paddle.x + this.paddle.width &&
            this.ball.dy > 0) {

            // Calculate hit position for angle variation
            const hitPos = (this.ball.x - this.paddle.x) / this.paddle.width;
            const angle = (hitPos - 0.5) * Math.PI / 3; // Max 60 degrees

            const speed = Math.sqrt(this.ball.dx * this.ball.dx + this.ball.dy * this.ball.dy);
            this.ball.dx = Math.sin(angle) * speed;
            this.ball.dy = -Math.abs(Math.cos(angle) * speed);

            this.createImpactParticles(this.ball.x, this.ball.y, '#00ff00');
            this.screenShake = 3;
        }

        // Brick collisions
        for (let i = this.bricks.length - 1; i >= 0; i--) {
            const brick = this.bricks[i];

            if (this.ball.x + this.ball.radius >= brick.x &&
                this.ball.x - this.ball.radius <= brick.x + brick.width &&
                this.ball.y + this.ball.radius >= brick.y &&
                this.ball.y - this.ball.radius <= brick.y + brick.height) {

                // Determine collision side
                const ballCenterX = this.ball.x;
                const ballCenterY = this.ball.y;
                const brickCenterX = brick.x + brick.width / 2;
                const brickCenterY = brick.y + brick.height / 2;

                const dx = ballCenterX - brickCenterX;
                const dy = ballCenterY - brickCenterY;

                if (Math.abs(dx / brick.width) > Math.abs(dy / brick.height)) {
                    this.ball.dx = -this.ball.dx;
                } else {
                    this.ball.dy = -this.ball.dy;
                }

                // Create explosion effect
                this.createBrickExplosion(brick);

                // Remove brick and update score
                this.bricks.splice(i, 1);
                this.score += 10 * this.level;
                this.updateUI();

                this.screenShake = 5;
                break;
            }
        }
    }

    checkGameState() {
        if (this.bricks.length === 0) {
            this.level++;
            this.gameState = 'levelComplete';
            this.showOverlay('LEVEL COMPLETE!', `Level ${this.level - 1} cleared! Press SPACE for next level`);

            // Increase difficulty
            this.ball.speed += 0.5;
            this.createBricks();
        }
    }

    createImpactParticles(x, y, color) {
        for (let i = 0; i < 8; i++) {
            this.particles.push({
                x: x,
                y: y,
                dx: (Math.random() - 0.5) * 6,
                dy: (Math.random() - 0.5) * 6,
                life: 30,
                maxLife: 30,
                color: color,
                size: Math.random() * 3 + 1,
                alpha: 1
            });
        }
    }

    createBrickExplosion(brick) {
        for (let i = 0; i < 15; i++) {
            this.particles.push({
                x: brick.x + brick.width / 2,
                y: brick.y + brick.height / 2,
                dx: (Math.random() - 0.5) * 8,
                dy: (Math.random() - 0.5) * 8,
                life: 40,
                maxLife: 40,
                color: brick.color,
                size: Math.random() * 4 + 2,
                alpha: 1
            });
        }
    }

    render() {
        // Apply screen shake
        this.ctx.save();
        if (this.screenShake > 0) {
            const shakeX = (Math.random() - 0.5) * this.screenShake;
            const shakeY = (Math.random() - 0.5) * this.screenShake;
            this.ctx.translate(shakeX, shakeY);
        }

        // Clear canvas with fade effect
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Render game objects
        this.renderBricks();
        this.renderPaddle();
        this.renderBall();
        this.renderParticles();

        this.ctx.restore();
    }

    renderBricks() {
        this.bricks.forEach(brick => {
            // Glow effect
            this.ctx.shadowColor = brick.color;
            this.ctx.shadowBlur = 10 + this.glowIntensity * 5;

            // Brick body
            this.ctx.fillStyle = brick.color;
            this.ctx.fillRect(brick.x, brick.y, brick.width, brick.height);

            // Inner glow
            this.ctx.fillStyle = `rgba(255, 255, 255, ${0.3 + this.glowIntensity * 0.2})`;
            this.ctx.fillRect(brick.x + 2, brick.y + 2, brick.width - 4, brick.height - 4);

            // Reset shadow
            this.ctx.shadowBlur = 0;
        });
    }

    renderPaddle() {
        // Glow effect
        this.ctx.shadowColor = '#00ff00';
        this.ctx.shadowBlur = 15;

        // Paddle gradient
        const gradient = this.ctx.createLinearGradient(
            this.paddle.x, this.paddle.y,
            this.paddle.x, this.paddle.y + this.paddle.height
        );
        gradient.addColorStop(0, '#00ff00');
        gradient.addColorStop(1, '#008800');

        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(this.paddle.x, this.paddle.y, this.paddle.width, this.paddle.height);

        // Highlight
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        this.ctx.fillRect(this.paddle.x, this.paddle.y, this.paddle.width, 3);

        this.ctx.shadowBlur = 0;
    }

    renderBall() {
        // Ball trail
        this.ball.trail.forEach((point, index) => {
            const alpha = index / this.ball.trail.length;
            this.ctx.fillStyle = `rgba(0, 255, 255, ${alpha * 0.5})`;
            this.ctx.beginPath();
            this.ctx.arc(point.x, point.y, this.ball.radius * alpha, 0, Math.PI * 2);
            this.ctx.fill();
        });

        // Ball glow
        this.ctx.shadowColor = '#00ffff';
        this.ctx.shadowBlur = 20;

        // Ball gradient
        const gradient = this.ctx.createRadialGradient(
            this.ball.x, this.ball.y, 0,
            this.ball.x, this.ball.y, this.ball.radius
        );
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.7, '#00ffff');
        gradient.addColorStop(1, '#0088aa');

        this.ctx.fillStyle = gradient;
        this.ctx.beginPath();
        this.ctx.arc(this.ball.x, this.ball.y, this.ball.radius, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.shadowBlur = 0;
    }

    renderParticles() {
        this.particles.forEach(particle => {
            this.ctx.save();
            this.ctx.globalAlpha = particle.alpha;
            this.ctx.shadowColor = particle.color;
            this.ctx.shadowBlur = 5;

            this.ctx.fillStyle = particle.color;
            this.ctx.beginPath();
            this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            this.ctx.fill();

            this.ctx.restore();
        });
    }

    gameLoop() {
        this.update();
        this.render();
        requestAnimationFrame(() => this.gameLoop());
    }
}

// Initialize game when page loads
document.addEventListener('DOMContentLoaded', () => {
    new NeonBrickBreaker();
});
