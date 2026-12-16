const theme = document.querySelector("#theme");
const search = document.querySelector("#search");
const books = [...document.querySelectorAll("#book-list article")];
const empty = document.querySelector("#empty");
const library = document.querySelector("#library-view");
const reader = document.querySelector("#reader-view");
const resume = document.querySelector("#open-reader");
const chapter = document.querySelector("#chapter");
const contents = document.querySelector("#contents");
const contentsToggle = document.querySelector("#toggle-contents");
const size = document.querySelector("#type-size");
const file = document.querySelector("#file");
const importStatus = document.querySelector("#import-status");

theme.addEventListener("change", () => {
  document.documentElement.dataset.theme = theme.value;
});

search.addEventListener("input", () => {
  const query = search.value.trim().toLowerCase();
  for (const book of books)
    book.hidden = !book.textContent.toLowerCase().includes(query);
  empty.hidden = books.some((book) => !book.hidden);
});

resume.addEventListener("click", () => {
  library.hidden = true;
  reader.hidden = false;
  chapter.focus();
});

document.querySelector("#back-library").addEventListener("click", () => {
  reader.hidden = true;
  library.hidden = false;
  resume.focus();
});

contentsToggle.addEventListener("click", () => {
  contents.hidden = !contents.hidden;
  contentsToggle.setAttribute("aria-expanded", String(!contents.hidden));
});

size.addEventListener("input", () => {
  reader.style.setProperty("--reading-size", `${size.value}px`);
});

document.querySelector("#import").addEventListener("click", () => file.click());
file.addEventListener("change", () => {
  if (!file.files.length) return;
  importStatus.hidden = false;
  importStatus.textContent = `${file.files[0].name} selected for this preview.`;
});
