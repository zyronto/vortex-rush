// --- RÉGLAGES FACILES DU MINI-JEU CRAZY VORTEX ---
const GAME_CONFIG = {
    baseWinPoints: 15,      // Points de classement gagnés par manche terminée
    orbPoints: 5,           // Points supplémentaires par orbe cyan attrapé
    startSpeed: 2.6,        // Vitesse initiale des obstacles
    speedIncrease: 0.0018,  // Accélération progressive par frame
    spawnIntervalMs: 820    // Intervalle moyen d'apparition (ms)
};

// --- ÉTAT DU JOUEUR ---
let playerPseudo = localStorage.getItem('vr_pseudo') || 'Joueur_' + Math.floor(100 + Math.random() * 900);
let gamesPlayed = parseInt(localStorage.getItem('vr_games_played')) || 0;
let communityGames = parseInt(localStorage.getItem('vr_community_games')) || 0;

// --- PALIERS DE CAGNOTTE (5€ -> 50€ par tranches de 5€) ---
const GAMES_PER_TIER = 500;
const MAX_TIER = 10;
const PRIZE_SHARES = [0.40, 0.20, 0.10, 0.06, 0.06, 0.04, 0.04, 0.04, 0.03, 0.03];

// --- DONNÉES DU TOP 10 ---
const top10Data = [
    { rank: 1, name: "Kaelen_99", pts: 1420 },
    { rank: 2, name: "NovaDrift", pts: 1310 },
    { rank: 3, name: "ShadowPulse", pts: 1185 },
    { rank: 4, name: "ZedVortex", pts: 1040 },
    { rank: 5, name: "Lina_X", pts: 980 },
    { rank: 6, name: "AeroSpeed", pts: 890 },
    { rank: 7, name: "Nexo_FR", pts: 845 },
    { rank: 8, name: "CyberFox", pts: 790 },
    { rank: 9, name: "AxelR", pts: 720 },
    { rank: 10, name: "Mika_07", pts: 680 }
];

// --- MESSAGES INITIAUX DU CHAT ---
const initialMessages = [
    { type: "system", text: "⚡ Bienvenue sur Vortex Rush ! La cagnotte démarre à 5,00 € et grimpe jusqu'à 50,00 € !" },
    { type: "user", author: "NovaDrift", text: "Objectif faire monter le palier à 10 € ce soir !" },
    { type: "system", text: "🔥 ShadowPulse vient de gagner +15 pts sur Crazy Vortex !" }
];

// --- ÉTAT DU MOTEUR DE JEU ---
let gameState = {
    running: false,
    currentGameName: 'Crazy Vortex',
    animationId: null,
    spawnTimer: null,
    startTime: 0,
    elapsedSec: 0,
    score: 0,
    orbsCollected: 0,
    speed: GAME_CONFIG.startSpeed,
    player: { x: 260, y: 372, radius: 14, speed: 6.2 },
    obstacles: [],
    orbs: [],
    keys: { left: false, right: false }
};

// --- INITIALISATION ---
document.addEventListener('DOMContentLoaded', () => {
    const pseudoInput = document.getElementById('username-input');
    pseudoInput.value = playerPseudo;

    document.getElementById('save-pseudo-btn').addEventListener('click', () => {
        const val = pseudoInput.value.trim();
        if (val.length >= 2) {
            playerPseudo = val;
            localStorage.setItem('vr_pseudo', playerPseudo);
            addChatMessage("system", `✅ Pseudo mis à jour : ${playerPseudo}`);
        }
    });

    setupGameControls();
    updatePoolAndLeaderboard();
    renderInitialChat();
    updatePlayerUI();
});

// --- CALCUL DE LA CAGNOTTE (5€ -> 50€) & DU TOP 10 ---
function getPoolState() {
    const tier = Math.min(MAX_TIER, Math.floor(communityGames / GAMES_PER_TIER) + 1);
    const currentPool = tier * 5;
    const isMax = tier >= MAX_TIER;

    const prevThreshold = (tier - 1) * GAMES_PER_TIER;
    const nextThreshold = tier * GAMES_PER_TIER;
    const progressPercent = isMax
        ? 100
        : Math.min(100, Math.round(((communityGames - prevThreshold) / GAMES_PER_TIER) * 100));

    return {
        tier,
        currentPool,
        nextPool: Math.min(50, (tier + 1) * 5),
        nextThreshold,
        progressPercent,
        isMax
    };
}

function formatEuro(amount) {
    return amount.toFixed(2).replace('.', ',') + ' €';
}

function updatePoolAndLeaderboard() {
    const state = getPoolState();

    document.getElementById('current-pool-amount').textContent = formatEuro(state.currentPool);
    document.getElementById('pool-progress-bar').style.width = state.progressPercent + '%';

    const tierText = document.getElementById('pool-tier-text');
    if (state.isMax) {
        tierText.innerHTML = `Palier maximum atteint : <strong>Niveau 10 / 10 (50,00 €)</strong> !`;
    } else {
        tierText.innerHTML = `
            Palier actuel : <strong>Niveau ${state.tier} / ${MAX_TIER}</strong>
            (<span>${communityGames.toLocaleString('fr-FR')}</span> / <span>${state.nextThreshold.toLocaleString('fr-FR')}</span> parties pour passer à <strong>${formatEuro(state.nextPool)}</strong>)
        `;
    }

    const list = document.getElementById('leaderboard-list');
    list.innerHTML = '';

    top10Data.forEach((player, index) => {
        const prizeAmount = state.currentPool * PRIZE_SHARES[index];
        const li = document.createElement('li');
        li.className = `rank-item ${player.rank <= 3 ? 'top-' + player.rank : ''}`;
        li.innerHTML = `
            <div class="rank-left">
                <span class="rank-num">#${player.rank}</span>
                <span>${player.name}</span>
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-size:0.8rem; color:#8b9bb4;">${player.pts} pts</span>
                <span class="rank-prize">${formatEuro(prizeAmount)}</span>
            </div>
        `;
        list.appendChild(li);
    });
}

// --- GESTION DU CHAT & ANTI-SPAM ---
function renderInitialChat() {
    initialMessages.forEach(m => {
        addChatMessage(m.type, m.text, m.author);
    });
}

function addChatMessage(type, text, author = "") {
    const container = document.getElementById('chat-messages');
    const div = document.createElement('div');

    if (type === "system") {
        div.className = "msg msg-system";
        div.textContent = text;
    } else {
        div.className = "msg";
        div.innerHTML = `<span class="msg-author">${author}:</span><span>${escapeHTML(text)}</span>`;
    }

    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
}

document.getElementById('chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if (!text) return;

    if (text.includes('http://') || text.includes('https://') || text.includes('.com')) {
        addChatMessage("system", "⚠️ Les liens sont désactivés dans le chat public.");
        input.value = '';
        return;
    }

    addChatMessage("user", text, playerPseudo);
    input.value = '';
});

function updatePlayerUI() {
    document.getElementById('games-played-count').textContent = gamesPlayed;

    const lockNotice = document.getElementById('chat-lock-notice');
    const chatForm = document.getElementById('chat-form');
    const leftCount = document.getElementById('games-left-to-chat');

    if (gamesPlayed >= 3) {
        lockNotice.classList.add('hidden');
        chatForm.classList.remove('hidden');
    } else {
        leftCount.textContent = 3 - gamesPlayed;
    }
}

// --- LANCEMENT & MOTEUR DE CRAZY VORTEX ---
function launchGame(gameName) {
    gameState.currentGameName = gameName;
    document.getElementById('modal-game-title').textContent = `⚡ ${gameName.toUpperCase()}`;
    document.getElementById('game-modal').classList.remove('hidden');
    startVortexRound();
}

function closeGameModal() {
    stopGameLoop();
    document.getElementById('game-modal').classList.add('hidden');
}

function stopGameLoop() {
    gameState.running = false;
    if (gameState.animationId) cancelAnimationFrame(gameState.animationId);
    if (gameState.spawnTimer) clearInterval(gameState.spawnTimer);
}

function startVortexRound() {
    const canvas = document.getElementById('vortex-canvas');
    stopGameLoop();

    document.getElementById('game-over-overlay').classList.add('hidden');

    gameState.running = true;
    gameState.startTime = performance.now();
    gameState.elapsedSec = 0;
    gameState.score = 0;
    gameState.orbsCollected = 0;
    gameState.speed = GAME_CONFIG.startSpeed;
    gameState.player.x = canvas.width / 2;
    gameState.obstacles = [];
    gameState.orbs = [];

    document.getElementById('hud-score').textContent = '0';
    document.getElementById('hud-orbs').textContent = '0';
    document.getElementById('hud-time').textContent = '0.0s';

    gameState.spawnTimer = setInterval(() => {
        if (!gameState.running) return;
        spawnWave(canvas.width);
    }, GAME_CONFIG.spawnIntervalMs);

    gameState.animationId = requestAnimationFrame(gameLoop);
}

function spawnWave(canvasWidth) {
    const gapWidth = 115;
    const gapX = 35 + Math.random() * (canvasWidth - gapWidth - 70);
    const barHeight = 16;

    gameState.obstacles.push({
        y: -20,
        height: barHeight,
        gapX: gapX,
        gapWidth: gapWidth,
        canvasWidth: canvasWidth
    });

    if (Math.random() < 0.75) {
        gameState.orbs.push({
            x: gapX + gapWidth / 2,
            y: -48,
            radius: 9
        });
    }
}

function gameLoop(now) {
    if (!gameState.running) return;

    const canvas = document.getElementById('vortex-canvas');
    const ctx = canvas.getContext('2d');
    const p = gameState.player;

    gameState.elapsedSec = (now - gameState.startTime) / 1000;
    gameState.speed += GAME_CONFIG.speedIncrease;
    gameState.score += Math.round(gameState.speed * 0.4);

    if (gameState.keys.left) p.x -= p.speed;
    if (gameState.keys.right) p.x += p.speed;
    p.x = Math.max(p.radius + 8, Math.min(canvas.width - p.radius - 8, p.x));

    ctx.fillStyle = '#050811';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(0, 240, 255, 0.07)';
    ctx.lineWidth = 1;
    for (let x = 40; x < canvas.width; x += 65) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }

    for (let i = gameState.obstacles.length - 1; i >= 0; i--) {
        const obs = gameState.obstacles[i];
        obs.y += gameState.speed;

        ctx.fillStyle = '#ff2a6d';
        ctx.fillRect(0, obs.y, obs.gapX, obs.height);
        ctx.fillRect(obs.gapX + obs.gapWidth, obs.y, obs.canvasWidth - (obs.gapX + obs.gapWidth), obs.height);

        const hitY = (p.y - p.radius < obs.y + obs.height) && (p.y + p.radius > obs.y);
        const insideGap = (p.x - p.radius > obs.gapX) && (p.x + p.radius < obs.gapX + obs.gapWidth);

        if (hitY && !insideGap) {
            finishRound();
            return;
        }

        if (obs.y > canvas.height + 30) {
            gameState.obstacles.splice(i, 1);
        }
    }

    for (let i = gameState.orbs.length - 1; i >= 0; i--) {
        const orb = gameState.orbs[i];
        orb.y += gameState.speed;

        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#00f0ff';
        ctx.fill();

        const dx = p.x - orb.x;
        const dy = p.y - orb.y;
        const dist = Math.hypot(dx, dy);

        if (dist < p.radius + orb.radius) {
            gameState.orbsCollected++;
            gameState.score += 50;
            gameState.orbs.splice(i, 1);
            continue;
        }

        if (orb.y > canvas.height + 30) {
            gameState.orbs.splice(i, 1);
        }
    }

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#00f0ff';
    ctx.stroke();

    document.getElementById('hud-score').textContent = gameState.score;
    document.getElementById('hud-orbs').textContent = gameState.orbsCollected;
    document.getElementById('hud-time').textContent = gameState.elapsedSec.toFixed(1) + 's';

    gameState.animationId = requestAnimationFrame(gameLoop);
}

function finishRound() {
    stopGameLoop();

    const oldTier = getPoolState().tier;
    const earnedPoints = GAME_CONFIG.baseWinPoints + (gameState.orbsCollected * GAME_CONFIG.orbPoints);

    gamesPlayed++;
    communityGames++;
    localStorage.setItem('vr_games_played', gamesPlayed);
    localStorage.setItem('vr_community_games', communityGames);

    const newState = getPoolState();
    updatePoolAndLeaderboard();
    updatePlayerUI();

    addChatMessage("system", `🎮 ${playerPseudo} a terminé une manche sur ${gameState.currentGameName} (+${earnedPoints} pts, score ${gameState.score}) !`);

    if (newState.tier > oldTier) {
        addChatMessage("system", `🚀 PALIER DÉBLOQUÉ ! La cagnotte passe à ${formatEuro(newState.currentPool)} !`);
    }

    document.getElementById('game-over-stats').textContent =
        `Score : ${gameState.score} • Orbes : ${gameState.orbsCollected} • Durée : ${gameState.elapsedSec.toFixed(1)}s`;
    document.getElementById('game-over-points').textContent = `+${earnedPoints} points ajoutés à ton compteur !`;
    document.getElementById('game-over-overlay').classList.remove('hidden');
}

function setupGameControls() {
    window.addEventListener('keydown', (e) => {
        if (!gameState.running) return;
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' || e.key === 'q' || e.key === 'Q') {
            gameState.keys.left = true;
        }
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
            gameState.keys.right = true;
        }
    });

    window.addEventListener('keyup', (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' || e.key === 'q' || e.key === 'Q') {
            gameState.keys.left = false;
        }
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
            gameState.keys.right = false;
        }
    });

    const canvas = document.getElementById('vortex-canvas');
    const moveToPointer = (clientX) => {
        if (!gameState.running) return;
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        gameState.player.x = (clientX - rect.left) * scaleX;
    };

    canvas.addEventListener('mousemove', (e) => {
        if (e.buttons === 1) moveToPointer(e.clientX);
    });
    canvas.addEventListener('pointerdown', (e) => moveToPointer(e.clientX));
    canvas.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' || e.buttons === 1) moveToPointer(e.clientX);
    });

    document.getElementById('close-game-btn').addEventListener('click', closeGameModal);
    document.getElementById('back-hub-btn').addEventListener('click', closeGameModal);
    document.getElementById('replay-game-btn').addEventListener('click', startVortexRound);
}

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, tag => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    }[tag]));
}
