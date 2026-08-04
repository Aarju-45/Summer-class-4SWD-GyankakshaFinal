const API_BASE_URL = "/api";
const session = () => JSON.parse(localStorage.getItem("currentUser") || "null");
const isAdmin = () => session()?.user?.role === "admin";
const authHeaders = () => ({ "Content-Type": "application/json", Authorization: `Bearer ${session()?.token || ""}` });
const formatGenreLabel = (genre) => String(genre).replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const escapeHtml = (value) => String(value || "").replace(/[&<>'"]/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]));

function buildFullBookCard(book) {
  const card = document.createElement("div");
  card.className = "book-card" + (Number(book.stock) < 5 ? " low-stock" : "");
  card.dataset.author = book.author.toLowerCase().replace(/\s+/g, "-"); card.dataset.genre = book.genre;
  card.innerHTML = `<img class="book-cover" src="${escapeHtml(book.cover || "images/placeholder-cover.jpg")}" alt="Cover of ${escapeHtml(book.title)}"><div class="book-info"><h3 class="book-title">${escapeHtml(book.title)}</h3><p class="book-meta">by ${escapeHtml(book.author)} <span class="genre-badge">${formatGenreLabel(book.genre)}</span></p><p class="book-desc">${escapeHtml(book.description)}</p><div class="book-card-footer"><span class="book-stock">${book.stock} in stock</span>${Number(book.stock)<5?'<span class="low-stock-stamp">Low stock</span>':''}</div><div class="book-actions"><button class="book-view-link borrow-book" data-id="${book.id}" ${Number(book.stock)<1?"disabled":""}>Borrow</button>${isAdmin()?`<a class="book-view-link" href="edit-book.html?id=${book.id}">Edit</a><button class="book-view-link delete-book" data-id="${book.id}">Delete</button>`:""}</div></div>`;
  return card;
}
function buildHomeBookCard(book) { const card=document.createElement("div"); card.className="book-card home-card"; card.innerHTML=`<img class="book-cover home-cover" src="${escapeHtml(book.cover || "images/placeholder-cover.jpg")}" alt="Cover of ${escapeHtml(book.title)}"><h3 class="book-title home-title">${escapeHtml(book.title)}</h3>`; return card; }
async function request(url, options={}) { const response=await fetch(API_BASE_URL+url, options); if(!response.ok){const raw=await response.text(); let body={}; try{body=JSON.parse(raw);}catch(_){} const staleRoute=raw.includes("Cannot POST") || raw.includes("Cannot PUT") || raw.includes("Cannot DELETE"); throw new Error(body.error || (staleRoute ? "Your backend is out of date. Stop it and run npm.cmd start again." : "Something went wrong."));} return response.status===204?null:response.json(); }

async function renderBooks() {
  const grid=document.getElementById("book-grid"); if(!grid) return;
  try { const books=await request("/books"); grid.innerHTML=""; books.forEach((book)=>grid.appendChild(buildFullBookCard(book))); filterBooks(); }
  catch(error){ grid.innerHTML=`<p>${escapeHtml(error.message)}</p>`; }
}
async function populateBookFilters() {
  const authorFilter = document.getElementById("author-filter"); const genreFilter = document.getElementById("genre-filter");
  try {
    const [authors, genres] = await Promise.all([request("/authors"), request("/genres")]);
    if (authorFilter) authorFilter.innerHTML = '<option value="all">All authors</option>' + authors.map((author) => `<option value="${escapeHtml(author.name.toLowerCase().replace(/\s+/g,"-"))}">${escapeHtml(author.name)}</option>`).join("");
    if (genreFilter) genreFilter.innerHTML = '<option value="all">All genres</option>' + genres.map((genre) => `<option value="${escapeHtml(genre.slug)}">${escapeHtml(genre.name)}</option>`).join("");
  } catch (_) {}
}
async function renderHomeBooks() { const row=document.getElementById("home-book-row"); if(!row)return; try { const books=await request("/books"); row.innerHTML=""; books.slice(0,4).forEach((book)=>row.appendChild(buildHomeBookCard(book))); }catch(_){} }
function filterBooks(){ const text=document.getElementById("search-input")?.value.toLowerCase().trim()||""; const genre=document.getElementById("genre-filter")?.value||"all"; const author=document.getElementById("author-filter")?.value||"all"; document.querySelectorAll(".book-card:not(.home-card)").forEach((card)=>{card.style.display=(card.querySelector(".book-title").textContent.toLowerCase().includes(text)&&(genre==="all"||card.dataset.genre===genre)&&(author==="all"||card.dataset.author===author))?"flex":"none";}); }
document.getElementById("search-input")?.addEventListener("input",filterBooks); document.getElementById("genre-filter")?.addEventListener("change",filterBooks); document.getElementById("author-filter")?.addEventListener("change",filterBooks);

document.addEventListener("click", async (event)=>{
  const borrow=event.target.closest(".borrow-book"); const remove=event.target.closest(".delete-book");
  if(borrow){ if(!session()) return window.location.href="login.html"; try{await request(`/books/${borrow.dataset.id}/borrow`,{method:"POST",headers:authHeaders()}); alert("Book borrowed successfully."); renderBooks();}catch(e){alert(e.message);} }
  if(remove){ if(!confirm("Delete this book from the catalog?"))return; try{await request(`/books/${remove.dataset.id}`,{method:"DELETE",headers:authHeaders()}); renderBooks();}catch(e){alert(e.message);} }
});

const signupForm=document.getElementById("signup-form");
signupForm?.addEventListener("submit",async(event)=>{ event.preventDefault(); try{const data=await request("/auth/register",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({firstName:document.getElementById("first-name").value,lastName:document.getElementById("last-name").value,email:document.getElementById("signup-email").value,phone:document.getElementById("phone-number").value,password:document.getElementById("signup-password").value})}); localStorage.setItem("currentUser",JSON.stringify(data)); window.location.href="index.html";}catch(e){alert(e.message);} });
const loginForm=document.getElementById("login-form");
loginForm?.addEventListener("submit",async(event)=>{event.preventDefault();try{const data=await request("/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:document.getElementById("login-email").value,password:document.getElementById("login-password").value})});localStorage.setItem("currentUser",JSON.stringify(data));window.location.href="index.html";}catch(e){alert(e.message);}});

function showLoggedInState(){ const footer=document.querySelector(".sidebar-footer"), current=session(); if(!footer)return; const pill=footer.querySelector(".admin-pill"); if(pill) pill.textContent=current?.user?.role === "admin" ? "Admin" : "Reader"; if(!current){ document.querySelectorAll(".admin-only").forEach((item)=>item.hidden=true); return; } const link=footer.querySelector(".btn-ghost"); link.textContent="Log out";link.href="#";link.onclick=async(e)=>{e.preventDefault();try{await request("/auth/logout",{method:"POST",headers:authHeaders()});}catch(_){} localStorage.removeItem("currentUser");window.location.href="index.html";}; const greeting=document.createElement("p");greeting.className="user-greeting";greeting.textContent=`Hi, ${current.user.firstName}`;footer.prepend(greeting); document.querySelectorAll(".admin-only").forEach((item)=>item.hidden=!isAdmin()); }
showLoggedInState();

async function bookForm() {
  const form = document.getElementById("add-book-form");
  if (!form) return;
  if (!isAdmin()) { alert("Please log in as an administrator to manage books."); window.location.href = "login.html"; return; }
  const id = new URLSearchParams(location.search).get("id");
  try {
    const [authors, genres, book] = await Promise.all([
      request("/authors"), request("/genres"), id ? request(`/books/${id}`) : Promise.resolve(null),
    ]);
    const authorSelect = document.getElementById("book-author");
    const genreSelect = document.getElementById("book-genre");
    authorSelect.innerHTML = '<option value="" disabled>Select an author</option>' + authors.map((author) => `<option value="${escapeHtml(author.name)}">${escapeHtml(author.name)}</option>`).join("");
    genreSelect.innerHTML = '<option value="" disabled>Select a genre</option>' + genres.map((genre) => `<option value="${escapeHtml(genre.slug)}">${escapeHtml(genre.name)}</option>`).join("");
    if (book) {
      document.getElementById("book-title").value = book.title;
      authorSelect.value = book.author;
      genreSelect.value = book.genre;
      document.getElementById("book-stock").value = book.stock;
      document.getElementById("book-desc").value = book.description || "";
      document.getElementById("book-form-heading").textContent = "Edit Book";
      document.getElementById("book-form-submit").textContent = "Save Changes";
    }
  } catch (error) { alert(error.message); }
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const payload = new FormData();
    payload.append("title", document.getElementById("book-title").value);
    payload.append("author_name", document.getElementById("book-author").value);
    payload.append("genre", document.getElementById("book-genre").value);
    payload.append("stock", document.getElementById("book-stock").value);
    payload.append("description", document.getElementById("book-desc").value);
    const coverFile = document.getElementById("book-cover-file").files[0];
    if (coverFile) payload.append("coverFile", coverFile);
    try {
      await request(id ? `/books/${id}` : "/books", { method: id ? "PUT" : "POST", headers: { Authorization: `Bearer ${session()?.token || ""}` }, body: payload });
      location.href = "books.html";
    } catch (error) { alert(error.message); }
  });
}
bookForm(); renderBooks(); renderHomeBooks();
populateBookFilters();

async function renderMembers() {
  const body = document.getElementById("members-body"); if (!body) return;
  if (!isAdmin()) { body.innerHTML = '<tr><td colspan="4">Members are visible to administrators only.</td></tr>'; return; }
  try { const users = await request("/users", { headers: authHeaders() }); body.innerHTML = users.map((user) => `<tr><td>${escapeHtml(user.firstName + " " + user.lastName)}</td><td>${escapeHtml(user.email)}</td><td>${escapeHtml(user.phone || "—")}</td><td><span class="status-badge status-${user.role === "admin" ? "active" : "borrowed"}">${escapeHtml(user.role)}</span></td></tr>`).join("") || '<tr><td colspan="4">No members yet.</td></tr>'; } catch (e) { body.innerHTML = `<tr><td colspan="4">${escapeHtml(e.message)}</td></tr>`; }
}
async function renderLoans() {
  const body = document.getElementById("loans-body"); if (!body) return;
  if (!session()) { body.innerHTML = '<tr><td colspan="5">Please log in to view borrowing activity.</td></tr>'; return; }
  try { const loans = await request("/loans", { headers: authHeaders() }); body.innerHTML = loans.map((loan) => { const active = !loan.returned_at; return `<tr><td>${escapeHtml(loan.title)}</td><td>${escapeHtml(loan.first_name + " " + loan.last_name)}</td><td>${new Date(loan.borrowed_at).toLocaleDateString()}</td><td><span class="status-badge status-${active ? "borrowed" : "returned"}">${active ? "Borrowed" : "Returned"}</span></td><td>${active ? `<button class="book-view-link return-loan" data-id="${loan.id}">Return</button>` : "—"}</td></tr>`; }).join("") || '<tr><td colspan="5">No borrowing records yet.</td></tr>'; } catch (e) { body.innerHTML = `<tr><td colspan="5">${escapeHtml(e.message)}</td></tr>`; }
}
document.addEventListener("click", async (event) => { const button = event.target.closest(".return-loan"); if (!button) return; try { await request(`/loans/${button.dataset.id}/return`, { method: "POST", headers: authHeaders() }); renderLoans(); } catch (e) { alert(e.message); } });
renderMembers(); renderLoans();

async function renderCatalogEntity(type) {
  const body = document.getElementById("catalog-entity-body"); const form = document.getElementById("catalog-entity-form");
  if (!body || !form) return;
  if (!isAdmin()) { body.innerHTML = '<tr><td colspan="3">Please log in as an administrator to manage this catalog data.</td></tr>'; form.hidden = true; return; }
  const label = type === "authors" ? "Author" : "Genre";
  async function load() {
    try { const rows = await request(`/${type}`); body.innerHTML = rows.map((row) => `<tr><td>${escapeHtml(row.name)}</td><td>${row.book_count || 0}</td><td><button class="book-view-link catalog-edit" data-id="${row.id}" data-name="${escapeHtml(row.name)}">Edit</button> <button class="book-view-link catalog-delete" data-id="${row.id}">Delete</button></td></tr>`).join("") || `<tr><td colspan="3">No ${type} yet.</td></tr>`; } catch (e) { body.innerHTML = `<tr><td colspan="3">${escapeHtml(e.message)}</td></tr>`; }
  }
  form.addEventListener("submit", async (event) => { event.preventDefault(); const input = document.getElementById("catalog-name"); const id = form.dataset.id; try { await request(id ? `/${type}/${id}` : `/${type}`, { method: id ? "PUT" : "POST", headers: authHeaders(), body: JSON.stringify({ name: input.value }) }); input.value=""; form.dataset.id=""; document.getElementById("catalog-submit").textContent=`Add ${label}`; load(); } catch(e) { alert(e.message); } });
  body.addEventListener("click", async (event) => { const edit=event.target.closest(".catalog-edit"), remove=event.target.closest(".catalog-delete"); if(edit){ document.getElementById("catalog-name").value=edit.dataset.name; form.dataset.id=edit.dataset.id; document.getElementById("catalog-submit").textContent=`Save ${label}`; } if(remove && confirm(`Delete this ${label.toLowerCase()}?`)){ try { await request(`/${type}/${remove.dataset.id}`,{method:"DELETE",headers:authHeaders()}); load(); } catch(e) { alert(e.message); } } });
  load();
}
renderCatalogEntity(document.body.dataset.catalogEntity);
