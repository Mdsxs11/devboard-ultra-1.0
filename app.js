const saveBtn = document.getElementById("saveBtn");
const titleInput = document.getElementById("title");
const languageSelect = document.getElementById("language");
const codeInput = document.getElementById("code");
const snippetsContainer = document.getElementById("snippetsContainer");
const searchInput = document.getElementById("searchInput");
const filterLanguage = document.getElementById("filterLanguage");
const totalSnippets = document.getElementById("totalSnippets");
const mostUsed = document.getElementById("mostUsed");
const toggleTheme = document.getElementById("toggleTheme");
const exportBtn = document.getElementById("exportBtn");
const importBtn = document.getElementById("importBtn");
const importFile = document.getElementById("importFile");

let currentUser = localStorage.getItem("devUser");
if (!currentUser) {
    currentUser = prompt("Ingresa tu nombre:");
    localStorage.setItem("devUser", currentUser);
}
document.querySelector("header h1").textContent += " - " + currentUser;

let snippets = JSON.parse(localStorage.getItem("devboard_" + currentUser)) || [];
let editingId = null;

/* Guardar */
saveBtn.onclick = () => {
    const title = titleInput.value.trim();
    const language = languageSelect.value;
    const code = codeInput.value.trim();
    if (!title || !code) return alert("Completa todos los campos");

    if (editingId) {
        snippets = snippets.map(s =>
            s.id === editingId ? { ...s, title, language, code } : s
        );
        editingId = null;
    } else {
        snippets.push({
            id: Date.now(),
            title,
            language,
            code,
            createdAt: new Date().toLocaleDateString(),
            lines: code.split("\n").length
        });
    }

    localStorage.setItem("devboard_" + currentUser, JSON.stringify(snippets));
    resetForm();
    renderSnippets();
};

/* Render */
function renderSnippets() {
    snippetsContainer.innerHTML = "";

    const search = searchInput.value.toLowerCase();
    const filter = filterLanguage.value;

    const filtered = snippets.filter(s =>
        (s.title.toLowerCase().includes(search) ||
         s.code.toLowerCase().includes(search)) &&
        (filter === "all" || s.language === filter)
    );

    filtered.forEach(snippet => {
        const card = document.createElement("div");
        card.classList.add("snippet-card");

        card.innerHTML = `
            <h3>${snippet.title}</h3>
            <div>${snippet.language} • ${snippet.createdAt} • ${snippet.lines} líneas</div>
            <pre><code class="language-${snippet.language.toLowerCase()}">
${snippet.code.replace(/</g,"&lt;")}
            </code></pre>
            <div class="card-actions">
                <button class="edit-btn">Editar</button>
                <button class="delete-btn">Eliminar</button>
                <button class="copy-btn">Copiar</button>
            </div>
        `;

        card.querySelector(".edit-btn").onclick = () => {
            titleInput.value = snippet.title;
            languageSelect.value = snippet.language;
            codeInput.value = snippet.code;
            editingId = snippet.id;
        };

        card.querySelector(".delete-btn").onclick = () => {
            if (!confirm("¿Seguro que quieres eliminar?")) return;
            snippets = snippets.filter(s => s.id !== snippet.id);
            localStorage.setItem("devboard_" + currentUser, JSON.stringify(snippets));
            renderSnippets();
        };

        card.querySelector(".copy-btn").onclick = () => {
            navigator.clipboard.writeText(snippet.code);
        };

        snippetsContainer.appendChild(card);
    });

    hljs.highlightAll();
    updateStats();
}

/* Stats */
function updateStats() {
    totalSnippets.textContent = snippets.length;

    const count = {};
    snippets.forEach(s => {
        count[s.language] = (count[s.language] || 0) + 1;
    });

    let maxLang = "-";
    let maxCount = 0;

    for (let lang in count) {
        if (count[lang] > maxCount) {
            maxLang = lang;
            maxCount = count[lang];
        }
    }

    mostUsed.textContent = maxLang;
}

/* Filtros */
searchInput.oninput = renderSnippets;
filterLanguage.onchange = renderSnippets;

/* Tema automático */
if (!localStorage.getItem("theme")) {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (prefersDark) document.body.classList.add("dark");
}

toggleTheme.onclick = () => {
    document.body.classList.toggle("dark");
    localStorage.setItem("theme", document.body.classList.contains("dark"));
};

/* Exportar */
exportBtn.onclick = () => {
    const blob = new Blob([JSON.stringify(snippets, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "devboard.json";
    a.click();
    URL.revokeObjectURL(url);
};

/* Importar seguro */
importBtn.onclick = () => importFile.click();

importFile.onchange = (e) => {
    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const imported = JSON.parse(event.target.result);
            if (!Array.isArray(imported)) return alert("Archivo inválido");

            const valid = imported.filter(i => i.title && i.language && i.code);
            snippets = [...snippets, ...valid];

            localStorage.setItem("devboard_" + currentUser, JSON.stringify(snippets));
            renderSnippets();
        } catch {
            alert("Error leyendo archivo");
        }
    };
    reader.readAsText(e.target.files[0]);
};

function resetForm() {
    titleInput.value = "";
    codeInput.value = "";
    languageSelect.value = "HTML";
}

renderSnippets();
