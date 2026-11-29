// --- ÉTAT DU JOUEUR (Sauvegardé dans le navigateur pour la V1) ---
let playerPseudo = localStorage.getItem('vr_pseudo') || 'Joueur_' + Math.floor(100 + Math.random() * 900);
let gamesPlayed = parseInt(localStorage.getItem('vr_games_played')) || 0;
let communityGames = 2660;

// --- DONNÉES DU TOP 10 (Avec tes récompenses exactes) ---
const top10Data = [
    { rank: 1, name: "Kaelen_99", pts: 1420, prize: "10,00 €" },
    { rank: 2, name: "NovaDrift", pts: 1310, prize: "5,00 €" },
    { rank: 3, name: "ShadowPulse", pts: 1185, prize: "2,50 €" },
    { rank: 4, name: "ZedVortex", pts: 1040, prize: "2,00 €" },
    { rank: 5, name: "Lina_X", pts: 980, prize: "2,00 €" },
    { rank: 6, name: "AeroSpeed", pts: 890, prize: "1,00 €" },
    { rank: 7, name: "Nexo_FR", pts: 845, prize: "1,00 €" },
    { rank: 8, name: "CyberFox", pts: 790, prize: "1,00 €" },
    { rank: 9, name: "AxelR", pts: 720, prize: "1,00 €" },
    { rank: 10, name: "Mika_07", pts: 680, prize: "1,00 €" }
];

// --- MESSAGES INITIAUX DU CHAT ---
const initialMessages = [
    { type: "system", text: "⚡ Bienvenue sur Vortex Rush ! Fais monter la jauge pour débloquer le palier 40,00 €." },
    { type: "user", author: "NovaDrift", text: "Je suis à 110 pts du Top 1, ça va chauffer ce soir !" },
    { type: "system", text: "🔥 ShadowPulse vient de gagner +15 pts sur Vortex Core !" },
    { type: "user", author: "Lina_X", text: "Plus que 340 parties pour faire monter la cagnotte !" }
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

    renderLeaderboard();
    renderInitialChat();
    updatePlayerUI();
});

// --- AFFICHAGE DU CLASSEMENT ---
function renderLeaderboard() {
    const list = document.getElementById('leaderboard-list');
    list.innerHTML = '';

    top10Data.forEach(player => {
        const li = document.createElement('li');
        li.className = `rank-item ${player.rank <= 3 ? 'top-' + player.rank : ''}`;
        li.innerHTML = `
            <div class="rank-left">
                <span class="rank-num">#${player.rank}</span>
                <span>${player.name}</span>
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-size:0.8rem; color:#8b9bb4;">${player.pts} pts</span>
                <span class="rank-prize">${player.prize}</span>
            </div>
        `;
        list.appendChild(li);
    });
}

// --- GESTION DU CHAT & ANTI-SPAM (3 PARTIES REQUISES) ---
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

    // Blocage simple des liens pour éviter le spam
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

// --- SIMULATION DE LANCEMENT DU JEU (PROCHAINE ÉTAPE) ---
function launchGame(gameName) {
    gamesPlayed++;
    communityGames++;
    localStorage.setItem('vr_games_played', gamesPlayed);

    // Mise à jour de la jauge dynamique
    document.getElementById('total-community-games').textContent = communityGames.toLocaleString('fr-FR');
    const percent = Math.min(100, Math.round((communityGames / 3000) * 100));
    document.getElementById('pool-progress-bar').style.width = percent + '%';

    updatePlayerUI();
    addChatMessage("system", `🎮 ${playerPseudo} a terminé une manche de ${gameName} (+15 pts) !`);
}

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, tag => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    }[tag]));
}
