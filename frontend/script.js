/* =========================================================
   GYAN KAKSHA — script.js
   Beginner-friendly JS: no frameworks, just the basics.

   Books live in a real SQLite database, served by the Node.js
   server in /server. This uses fetch() to talk to that server.
   Make sure the server is running (npm start inside /server)
   before opening these pages, or book lists will be empty.
   ========================================================= */

const API_BASE_URL = "http://localhost:3000/api";

/* ---------- Helper: turn "war-fiction" into "War Fiction" for display ---------- */
function formatGenreLabel(genre) {
  return genre.replace(/-/g, " ").replace(/\b\w/g, function (firstLetter) {
    return firstLetter.toUpperCase();
  });
}

/* ---------- Helper: build one full book card (used on Books page) ---------- */
function buildFullBookCard(book) {
  const card = document.createElement("div");
  card.className = "book-card";
  card.dataset.author = book.author.toLowerCase().replace(/\s+/g, "-");
  card.dataset.genre = book.genre;

  const isLowStock = Number(book.stock) < 5;
  if (isLowStock) {
    card.classList.add("low-stock");
  }

  const coverSrc = book.cover ? book.cover : "images/placeholder-cover.jpg";

  card.innerHTML =
    '<img class="book-cover" src="' +
    coverSrc +
    '" alt="Cover of ' +
    book.title +
    '" />' +
    '<div class="book-info">' +
    '<h3 class="book-title">' +
    book.title +
    "</h3>" +
    '<p class="book-meta">by ' +
    book.author +
    ' <span class="genre-badge">' +
    formatGenreLabel(book.genre) +
    "</span></p>" +
    '<p class="book-desc">' +
    (book.description || "") +
    "</p>" +
    '<div class="book-card-footer">' +
    '<span class="book-stock">' +
    book.stock +
    " in stock</span>" +
    (isLowStock ? '<span class="low-stock-stamp">Low stock</span>' : "") +
    "</div>" +
    '<a href="#" class="book-view-link">View details →</a>' +
    "</div>";

  return card;
}

/* ---------- Helper: build one simple cover+title card (used on Home page) ---------- */
function buildHomeBookCard(book) {
  const card = document.createElement("div");
  card.className = "book-card home-card";
  card.dataset.author = book.author.toLowerCase().replace(/\s+/g, "-");
  card.dataset.genre = book.genre;

  const coverSrc = book.cover ? book.cover : "images/placeholder-cover.jpg";

  card.innerHTML =
    '<img class="book-cover home-cover" src="' +
    coverSrc +
    '" alt="Cover of ' +
    book.title +
    '" />' +
    '<h3 class="book-title home-title">' +
    book.title +
    "</h3>";

  return card;
}

/* =========================================================
   BOOKS PAGE — fetch every book from the server and show it
   ========================================================= */

const bookGrid = document.getElementById("book-grid");

if (bookGrid) {
  fetch(API_BASE_URL + "/books")
    .then(function (response) {
      return response.json();
    })
    .then(function (books) {
      books.forEach(function (book) {
        bookGrid.appendChild(buildFullBookCard(book));
      });
    })
    .catch(function (error) {
      console.error("Could not load books. Is the server running?", error);
      bookGrid.innerHTML =
        "<p>Could not load books. Make sure the server is running.</p>";
    });
}

/* =========================================================
   HOME PAGE — fetch books and show the first 4 (cover + title only)
   ========================================================= */

const homeBookRow = document.getElementById("home-book-row");

if (homeBookRow) {
  fetch(API_BASE_URL + "/books")
    .then(function (response) {
      return response.json();
    })
    .then(function (books) {
      const firstFour = books.slice(0, 4);
      firstFour.forEach(function (book) {
        homeBookRow.appendChild(buildHomeBookCard(book));
      });
    })
    .catch(function (error) {
      console.error("Could not load books. Is the server running?", error);
    });
}

/* =========================================================
   BOOKS PAGE (and Home page) — live search, genre + author filter
   ========================================================= */

const searchInput = document.getElementById("search-input");
const genreFilter = document.getElementById("genre-filter");
const authorFilter = document.getElementById("author-filter");

function filterBooks() {
  // Query fresh every time, since book cards are added later by fetch().
  const bookCards = document.querySelectorAll(".book-card");

  const searchText = searchInput ? searchInput.value.toLowerCase().trim() : "";
  const selectedGenre = genreFilter ? genreFilter.value : "all";
  const selectedAuthor = authorFilter ? authorFilter.value : "all";

  bookCards.forEach(function (card) {
    const title = card.querySelector(".book-title").textContent.toLowerCase();
    const cardGenre = card.dataset.genre || "";
    const cardAuthor = card.dataset.author || "";

    const matchesSearch = title.includes(searchText);
    const matchesGenre = selectedGenre === "all" || cardGenre === selectedGenre;
    const matchesAuthor =
      selectedAuthor === "all" || cardAuthor === selectedAuthor;

    if (matchesSearch && matchesGenre && matchesAuthor) {
      card.style.display = "flex";
    } else {
      card.style.display = "none";
    }
  });
}

if (searchInput) {
  searchInput.addEventListener("input", filterBooks);
}

if (genreFilter) {
  genreFilter.addEventListener("change", filterBooks);
}

if (authorFilter) {
  authorFilter.addEventListener("change", filterBooks);
}

/* =========================================================
   MEMBERS PAGE — search by member name
   ========================================================= */

const memberSearchInput = document.getElementById("member-search-input");
const memberRows = document.querySelectorAll(".member-row");

function filterMembers() {
  const searchText = memberSearchInput.value.toLowerCase().trim();

  memberRows.forEach(function (row) {
    const name = row.dataset.name || "";
    row.style.display = name.includes(searchText) ? "" : "none";
  });
}

if (memberSearchInput) {
  memberSearchInput.addEventListener("input", filterMembers);
}

/* =========================================================
   RETURNED / BORROW PAGE — search + status filter
   ========================================================= */

const borrowSearchInput = document.getElementById("borrow-search-input");
const statusFilter = document.getElementById("status-filter");
const borrowRows = document.querySelectorAll(".borrow-row");

function filterBorrowRecords() {
  const searchText = borrowSearchInput
    ? borrowSearchInput.value.toLowerCase().trim()
    : "";
  const selectedStatus = statusFilter ? statusFilter.value : "all";

  borrowRows.forEach(function (row) {
    const rowText = row.dataset.search || "";
    const rowStatus = row.dataset.status || "";

    const matchesSearch = rowText.includes(searchText);
    const matchesStatus =
      selectedStatus === "all" || rowStatus === selectedStatus;

    row.style.display = matchesSearch && matchesStatus ? "" : "none";
  });
}

if (borrowSearchInput) {
  borrowSearchInput.addEventListener("input", filterBorrowRecords);
}

if (statusFilter) {
  statusFilter.addEventListener("change", filterBorrowRecords);
}

/* =========================================================
   ADD BOOK PAGE — send the new book to the server (POST)
   ========================================================= */

const addBookForm = document.getElementById("add-book-form");

if (addBookForm) {
  addBookForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const newBook = {
      title: document.getElementById("book-title").value.trim(),
      author: document.getElementById("book-author").value.trim(),
      genre: document.getElementById("book-genre").value,
      stock: Number(document.getElementById("book-stock").value),
      cover: document.getElementById("book-cover").value.trim(),
      description: document.getElementById("book-desc").value.trim(),
    };

    fetch(API_BASE_URL + "/books", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newBook),
    })
      .then(function (response) {
        if (!response.ok) {
          throw new Error("Server responded with an error.");
        }
        return response.json();
      })
      .then(function () {
        window.location.href = "books.html";
      })
      .catch(function (error) {
        console.error("Could not add the book. Is the server running?", error);
        alert(
          "Could not add the book. Make sure the server is running, then try again.",
        );
      });
  });
}

/* =========================================================
   SIGN UP PAGE — create an account, then log the user in
   (still using localStorage for now, not the database yet)
   ========================================================= */

const signupForm = document.getElementById("signup-form");

if (signupForm) {
  signupForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const newUser = {
      firstName: document.getElementById("first-name").value.trim(),
      lastName: document.getElementById("last-name").value.trim(),
      email: document.getElementById("signup-email").value.trim().toLowerCase(),
      phone: document.getElementById("phone-number").value.trim(),
      password: document.getElementById("signup-password").value,
    };

    const existingUsersJSON = localStorage.getItem("users");
    const existingUsers = existingUsersJSON
      ? JSON.parse(existingUsersJSON)
      : [];

    const emailTaken = existingUsers.some(function (user) {
      return user.email === newUser.email;
    });

    if (emailTaken) {
      alert(
        "An account with this email already exists. Please log in instead.",
      );
      return;
    }

    existingUsers.push(newUser);
    localStorage.setItem("users", JSON.stringify(existingUsers));
    localStorage.setItem("currentUser", JSON.stringify(newUser));

    window.location.href = "index.html";
  });
}

/* =========================================================
   LOG IN PAGE — check the account and log the user in
   (still using localStorage for now, not the database yet)
   ========================================================= */

const loginForm = document.getElementById("login-form");

if (loginForm) {
  loginForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const email = document
      .getElementById("login-email")
      .value.trim()
      .toLowerCase();
    const password = document.getElementById("login-password").value;

    const existingUsersJSON = localStorage.getItem("users");
    const existingUsers = existingUsersJSON
      ? JSON.parse(existingUsersJSON)
      : [];

    const matchedUser = existingUsers.find(function (user) {
      return user.email === email && user.password === password;
    });

    if (matchedUser) {
      localStorage.setItem("currentUser", JSON.stringify(matchedUser));
      window.location.href = "index.html";
    } else {
      alert(
        "Email or password is incorrect. Don't have an account yet? Sign up instead.",
      );
    }
  });
}

/* =========================================================
   EVERY SIDEBAR PAGE — show "Hi, [Name]" + Log out
   instead of the Log in button, if someone is logged in
   ========================================================= */

function showLoggedInState() {
  const sidebarFooter = document.querySelector(".sidebar-footer");
  if (!sidebarFooter) return;

  const currentUserJSON = localStorage.getItem("currentUser");
  if (!currentUserJSON) return;

  const currentUser = JSON.parse(currentUserJSON);

  const loginLink = sidebarFooter.querySelector(".btn-ghost");
  if (loginLink) {
    loginLink.textContent = "Log out";
    loginLink.setAttribute("href", "#");
    loginLink.addEventListener("click", function (event) {
      event.preventDefault();
      localStorage.removeItem("currentUser");
      window.location.href = "index.html";
    });
  }

  const greeting = document.createElement("p");
  greeting.className = "user-greeting";
  greeting.textContent = "Hi, " + currentUser.firstName;
  sidebarFooter.insertBefore(greeting, sidebarFooter.firstChild);
}

showLoggedInState();
