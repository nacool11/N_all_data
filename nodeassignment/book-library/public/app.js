const form = document.getElementById("book-form");
const list = document.getElementById("book-list");
const pagination = document.getElementById("pagination");
const message = document.getElementById("message");
const searchInput = document.getElementById("search");
const filterButtons = document.querySelectorAll(".filter");

const LIMIT = 6; // books per page
let currentStatus = ""; // '' means all
let currentPage = 1;
let searchTimer;

// ---------- Talk to the API ----------
async function loadBooks() {
  // URLSearchParams builds "page=1&limit=6&status=read..." safely
  const params = new URLSearchParams({ page: currentPage, limit: LIMIT });
  if (currentStatus) params.set("status", currentStatus);
  const term = searchInput.value.trim();
  if (term) params.set("search", term);

  const res = await fetch(`/api/books?${params}`);
  const result = await res.json();
  if (!res.ok) {
    showMessage(result.error, "error");
    return;
  }

  // e.g. we deleted the last book on page 3: go back to the new last page
  if (currentPage > result.totalPages) {
    currentPage = result.totalPages;
    return loadBooks();
  }

  renderBooks(result.data);
  renderPagination(result.page, result.totalPages, result.total);
}

async function addBook(book) {
  const res = await fetch("/api/books", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(book),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

async function updateStatus(id, status) {
  const res = await fetch(`/api/books/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
}

async function deleteBook(id) {
  const res = await fetch(`/api/books/${id}`, { method: "DELETE" });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
}

// ---------- Show books on the page ----------
function renderBooks(books) {
  if (books.length === 0) {
    list.innerHTML = '<p class="empty">No books found.</p>';
    return;
  }

  list.innerHTML = books
    .map(
      (b) => `
    <div class="book">
      <div class="cover c${b.id % 6}">
        ${escapeHtml(b.title.charAt(0).toUpperCase())}
        <span class="badge ${b.status}">${b.status}</span>
      </div>
      <h3>${escapeHtml(b.title)}</h3>
      <p class="author">by ${escapeHtml(b.author)}</p>
      ${b.description ? `<p class="description">${escapeHtml(b.description)}</p>` : ""}
      <span class="date">Added ${new Date(b.date).toLocaleDateString()}</span>
      <div class="actions">
        <button class="toggle" data-id="${b.id}" data-status="${b.status}">
          Mark as ${b.status === "read" ? "unread" : "read"}
        </button>
        <button class="delete" data-id="${b.id}">Delete</button>
      </div>
    </div>
  `,
    )
    .join("");
}

function renderPagination(page, totalPages, total) {
  const info = `<span class="page-info">${total} book${total === 1 ? "" : "s"}</span>`;

  if (totalPages <= 1) {
    pagination.innerHTML = total ? info : "";
    return;
  }

  let html = `<button class="page-btn" data-page="${page - 1}" ${page === 1 ? "disabled" : ""}>‹ Prev</button>`;
  for (let i = 1; i <= totalPages; i++) {
    html += `<button class="page-btn ${i === page ? "active" : ""}" data-page="${i}">${i}</button>`;
  }
  html += `<button class="page-btn" data-page="${page + 1}" ${page === totalPages ? "disabled" : ""}>Next ›</button>`;
  html += info;
  pagination.innerHTML = html;
}

// Stops user text from being interpreted as HTML (prevents XSS)
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function showMessage(text, type) {
  message.textContent = text;
  message.className = `message ${type}`;
}

// ---------- Events ----------
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await addBook({
      title: document.getElementById("title").value,
      author: document.getElementById("author").value,
      description: document.getElementById("description").value,
      status: document.getElementById("status").value,
    });
    form.reset();
    showMessage("Book added!", "success");
    currentPage = 1; // newest books are listed first, so show page 1
    loadBooks();
  } catch (err) {
    showMessage(err.message, "error");
  }
});

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentStatus = btn.dataset.status;
    currentPage = 1; // a new filter always starts from page 1
    loadBooks();
  });
});

// Debounce: wait 300ms after the last keystroke before calling the API
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    currentPage = 1;
    loadBooks();
  }, 300);
});

pagination.addEventListener("click", (e) => {
  const btn = e.target.closest(".page-btn");
  if (!btn || btn.disabled) return;
  currentPage = Number(btn.dataset.page);
  loadBooks();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

list.addEventListener("click", async (e) => {
  const id = e.target.dataset.id;
  if (!id) return;

  try {
    if (e.target.classList.contains("toggle")) {
      const newStatus = e.target.dataset.status === "read" ? "unread" : "read";
      await updateStatus(id, newStatus);
    } else if (e.target.classList.contains("delete")) {
      await deleteBook(id);
    }
    loadBooks();
  } catch (err) {
    showMessage(err.message, "error");
  }
});

loadBooks();
