// --- ÉTAT DU JOUEUR ---
let playerPseudo = localStorage.getItem('vr_pseudo') || 'Joueur_' + Math.floor(100 + Math.random() * 900);
let gamesPlayed = parseInt(localStorage.getItem('vr_games_played')) || 0;
let communityGames = parseInt(localStorage.getItem('vr_community_games')) || 0;

// --- PALIERS DE CAGNOTTE (5€ -> 50€ par tranches de 5€) ---
const GAMES_PER_TIER = 110; // Nombre de parties pour monter d'un palier
const MAX_TIER = 10;        // 10 paliers = 50 € max

// Répartition en % du Top 10 (Total = 100%)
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
    { type: "system", text: "🔥 ShadowPulse vient de gagner +15 pts sur Vortex Core !" }
];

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

    updatePoolAndLeaderboard();
    renderInitialChat();
    updatePlayerUI();
});

// --- CALCUL DE LA CAGNOTTE (5€ -> 50€) & DU TOP 10 ---
function getPoolState() {
    // Palier de 1 à 10
    const tier = Math.min(MAX_TIER, Math.floor(communityGames / GAMES_PER_TIER) + 1);
    const currentPool = tier * 5; // 5€, 10€, 15€ ... jusqu'à 50€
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

    // Mise à jour du bandeau cagnotte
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

    // Mise à jour dynamique des gains du Top 10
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

// --- LANCEMENT D'UNE PARTIE ---
function launchGame(gameName) {
    const oldTier = getPoolState().tier;

    gamesPlayed++;
    communityGames++;
    localStorage.setItem('vr_games_played', gamesPlayed);
    localStorage.setItem('vr_community_games', communityGames);

    const newState = getPoolState();
    updatePoolAndLeaderboard();
    updatePlayerUI();

    addChatMessage("system", `🎮 ${playerPseudo} a terminé une manche de ${gameName} (+15 pts) !`);

    if (newState.tier > oldTier) {
        addChatMessage("system", `🚀 PALIER DÉBLOQUÉ ! La cagnotte passe à ${formatEuro(newState.currentPool)} !`);
    }
}

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, tag => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    }[tag]));
}
