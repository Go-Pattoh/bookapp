// googleapi_mod.js
const GOOGLE_API = "https://www.googleapis.com/books/v1/volumes?q=";

const main = document.getElementById("featured-section");
const form = document.getElementById("form");
const search = document.getElementById("query");

// Load default results
returnBooks(GOOGLE_API + "javascript");

function returnBooks(url) {
  fetch(url)
    .then((res) => res.json())
    .then(function (data) {
      if (!data.items) {
        main.innerHTML = "<p>No results found.</p>";
        return;
      }

      main.innerHTML = ""; // clear section

      const div_bookrow = document.createElement("div");
      div_bookrow.setAttribute("class", "books");

      data.items.forEach((item) => {
        const volume = item.volumeInfo;

        const div_bookcolum = document.createElement("div");
        div_bookcolum.setAttribute("class", "book-column");

        // link around card (same as before)
        const link = document.createElement("a");
        link.href = volume.infoLink || "#";
        link.target = "_blank";
        link.setAttribute("class", "book-link");

        const div_bookcard = document.createElement("div");
        div_bookcard.setAttribute("class", "book-card");

        // Cover
        const image = document.createElement("img");
        image.setAttribute("class", "book-cover");
        if (volume.imageLinks && volume.imageLinks.thumbnail) {
          image.src = volume.imageLinks.thumbnail;
        } else {
          image.src = "https://via.placeholder.com/150x220?text=No+Cover";
        }

        // Title
        const title = document.createElement("h4");
        title.setAttribute("class", "book-title");
        title.innerHTML = volume.title || "No Title";

        // Authors
        const authors = document.createElement("p");
        authors.setAttribute("class", "book-authors");
        authors.innerHTML = volume.authors ? "By " + volume.authors.join(", ") : "Author Unknown";

        // Year
        const year = document.createElement("p");
        year.setAttribute("class", "book-year");
        year.innerHTML = volume.publishedDate ? "Published: " + volume.publishedDate.substring(0, 4) : "Year Unknown";

        // append book details
        div_bookcard.appendChild(image);
        div_bookcard.appendChild(title);
        div_bookcard.appendChild(authors);
        div_bookcard.appendChild(year);

        // Add download button area
        const controls = document.createElement("div");
        controls.style.display = "flex";
        controls.style.justifyContent = "center";
        controls.style.gap = "8px";
        controls.style.marginTop = "8px";

        // Download button
        const downloadBtn = document.createElement("button");
        downloadBtn.textContent = "Download";
        downloadBtn.style.padding = "6px 10px";
        downloadBtn.style.borderRadius = "6px";
        downloadBtn.style.border = "none";
        downloadBtn.style.cursor = "pointer";
        downloadBtn.classList.add("download-btn");

        // When download clicked:
        downloadBtn.addEventListener("click", async (ev) => {
          ev.preventDefault();
          ev.stopPropagation();

          const bookData = {
            googleId: item.id,
            title: volume.title || "",
            authors: volume.authors || [],
            publishedDate: volume.publishedDate || "",
            cover: (volume.imageLinks && volume.imageLinks.thumbnail) || "",
            infoLink: volume.infoLink || "",
            // include available access links if any
            accessInfo: item.accessInfo || {},
          };

          // Attempt to send to backend to save
          // NOTE: The website expects the user to be logged in — we will try to get a userId from localStorage (simple)
          const userId = localStorage.getItem("shelfcloud_userId") || null;

          if (!userId) {
            alert("Please register or login first (go to Home and create an account).");
            return;
          }

          try {
            const resp = await fetch("/api/download", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ userId, book: bookData }),
            });

            const result = await resp.json();
            if (!resp.ok) {
              alert("Failed to save download: " + (result.message || resp.statusText));
              return;
            }
          } catch (err) {
            console.error("Error saving download:", err);
            alert("Error saving download. Check server.");
            return;
          }

          // Create a JSON file for the user to download (metadata)
          const blob = new Blob([JSON.stringify(bookData, null, 2)], { type: "application/json" });
          const urlBlob = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = urlBlob;
          // safe filename
          const safeTitle = (volume.title || "book").replace(/[^\w\- ]+/g, "");
          a.download = ${safeTitle}.json;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(urlBlob);
        });

        // Add both the link and a separate download button
        controls.appendChild(downloadBtn);

        // clickable card still wrapped
        link.appendChild(div_bookcard);
        div_bookcolum.appendChild(link);

        // place the download control under the card visually
        div_bookcolum.appendChild(controls);

        div_bookrow.appendChild(div_bookcolum);
      });

      main.appendChild(div_bookrow);
    })
    .catch((err) => {
      console.error(err);
      main.innerHTML = "<p>Error loading books.</p>";
    });
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  main.innerHTML = "";

  const searchItem = search.value;
  if (searchItem) {
    returnBooks(GOOGLE_API + encodeURIComponent(searchItem));
    search.value = "";
  }
});

// Sidebar toggle (same as before)
document.addEventListener("DOMContentLoaded", function () {
  const toggleBtn = document.querySelector(".menu-toggle");
  const sidebar = document.getElementById("sidebar");

  if (toggleBtn && sidebar) {
    toggleBtn.addEventListener("click", () => {
      sidebar.classList.toggle("active");
    });
  }
});