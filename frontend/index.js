const BASE_URL = "http://127.0.0.1:3000/movielens/api";

let userRatings = new Map();
let page = 1;
let totalPages = 0;

let loadedMovies = [];
let searchResults = [];
let recommendationResults = [];

let searchMode = false;
let recommendationMode = false;

function setPagination(movies) {
  page = 1;
  totalPages = Math.ceil(movies.length / 10);
  if (totalPages <= 1) {
    document.getElementById("next-page-btn").disabled = true;
  } else {
    document.getElementById("next-page-btn").disabled = false;
  }
  document.getElementById("prev-page-btn").disabled = true;
}

async function getMovies(searchTerm = "") {
  const url = searchTerm
    ? `${BASE_URL}/movies?search=${encodeURIComponent(searchTerm)}`
    : `${BASE_URL}/movies?search`;

  const response = await fetch(url);
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(
      errorBody.detail || errorBody.message || "Failed to fetch movies",
    );
  }

  const data = await response.json();
  return data.movies;
}

async function getMoviesByTag(tag) {
  const response = await fetch(`${BASE_URL}/tags/movies`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ search: tag }),
  });
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(
      errorBody.detail || errorBody.message || "Failed to fetch movies by tag",
    );
  }

  const data = await response.json();
  return data.movies;
}

async function getMovieAverageRating(movieId) {
  const response = await fetch(`${BASE_URL}/ratings/${movieId}`);
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(
      errorBody.detail || errorBody.message || "Failed to fetch movie ratings",
    );
  }
  const movieRatings = await response.json();
  const totalRating = movieRatings.ratings.reduce(
    (sum, rating) => sum + rating.rating,
    0,
  );
  return Number((totalRating / movieRatings.ratings.length).toFixed(1));
}

function createStarRatingElements(averageRating) {
  const starElements = [];

  for (let i = 0; i < 5; i++) {
    let starElement = document.createElement("i");
    starElement.className = "rating-star";
    if (averageRating >= 1) {
      const fullStar = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "svg",
      );
      fullStar.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      fullStar.setAttribute("viewBox", "0 0 576 512");
      fullStar.innerHTML =
        '<path fill="currentColor" d="M316.9 18c-5.3-11-16.5-18-28.8-18s-23.4 7-28.8 18L195 150.3L51.4 171.5c-12 1.8-22 10.2-25.7 21.7s-.7 24.2 7.9 32.7L137.8 329l-24.6 145.7c-2 12 3 24.2 12.9 31.3s23 8 33.8 2.3l128.3-68.5l128.3 68.5c10.8 5.7 23.9 4.9 33.8-2.3s14.9-19.3 12.9-31.3L438.5 329l104.2-103.1c8.6-8.5 11.7-21.2 7.9-32.7s-13.7-19.9-25.7-21.7l-143.7-21.2z" />';
      starElement.appendChild(fullStar);
      starElements.push(starElement);
      averageRating -= 1;
    } else if (averageRating > 0.5) {
      const halfStar = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "svg",
      );
      halfStar.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      halfStar.setAttribute("viewBox", "0 0 576 512");
      halfStar.innerHTML =
        '<path fill="currentColor" d="m288 376.4l.1-.1l26.4 14.1l85.2 45.5l-16.5-97.6l-4.8-28.7l20.7-20.5l70.1-69.3l-96.1-14.2l-29.3-4.3l-12.9-26.6l-42.8-87.8l-.1.3zm175.1 98.3c2 12-3 24.2-12.9 31.3s-23 8-33.8 2.3l-128.3-68.5l-128.3 68.5c-10.8 5.7-23.9 4.8-33.8-2.3s-14.9-19.3-12.9-31.3L137.8 329L33.6 225.9c-8.6-8.5-11.7-21.2-7.9-32.7s13.7-19.9 25.7-21.7L195 150.3L259.4 18c5.4-11 16.5-18 28.8-18s23.4 7 28.8 18l64.3 132.3l143.6 21.2c12 1.8 22 10.2 25.7 21.7s.7 24.2-7.9 32.7L438.5 329z" />';
      starElement.appendChild(halfStar);
      starElements.push(starElement);
      averageRating = 0;
    } else {
      const emptyStar = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "svg",
      );
      emptyStar.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      emptyStar.setAttribute("viewBox", "0 -32 576 576");
      emptyStar.innerHTML =
        '<path fill="currentColor" d="M287.9 0c9.2 0 17.6 5.2 21.6 13.5l68.6 141.3l153.2 22.6c9 1.3 16.5 7.6 19.3 16.3s.5 18.1-5.9 24.5L433.6 328.4L459.8 484c1.5 9-2.2 18.1-9.7 23.5s-17.3 6-25.3 1.7l-137-73.2L151 509.1c-8.1 4.3-17.9 3.7-25.3-1.7s-11.2-14.5-9.7-23.5l26.2-155.6L31.1 218.2c-6.5-6.4-8.7-15.9-5.9-24.5s10.3-14.9 19.3-16.3l153.2-22.6l68.6-141.3C270.4 5.2 278.7 0 287.9 0m0 79l-52.5 108.2c-3.5 7.1-10.2 12.1-18.1 13.3L99 217.9l85.9 85.1c5.5 5.5 8.1 13.3 6.8 21l-20.3 119.7l105.2-56.2c7.1-3.8 15.6-3.8 22.6 0l105.2 56.2l-20.2-119.6c-1.3-7.7 1.2-15.5 6.8-21l85.9-85.1l-118.3-17.5c-7.8-1.2-14.6-6.1-18.1-13.3z" />';
      starElement.classList.add("empty");
      starElement.appendChild(emptyStar);
      starElements.push(starElement);
    }
  }
  return starElements;
}

function createUserRatingStarButtons(movieId) {
  const starButtons = [];
  for (let i = 1; i <= 5; i++) {
    const starElementButton = document.createElement("button");
    starElementButton.type = "button";
    starElementButton.className = "star-btn";
    starElementButton.setAttribute("data-score", i);

    const starElement = document.createElement("i");
    const btnEmptySvg = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "svg",
    );
    btnEmptySvg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    btnEmptySvg.setAttribute("viewBox", "0 -32 576 576");
    btnEmptySvg.innerHTML =
      '<path fill="currentColor" d="M287.9 0c9.2 0 17.6 5.2 21.6 13.5l68.6 141.3l153.2 22.6c9 1.3 16.5 7.6 19.3 16.3s.5 18.1-5.9 24.5L433.6 328.4L459.8 484c1.5 9-2.2 18.1-9.7 23.5s-17.3 6-25.3 1.7l-137-73.2L151 509.1c-8.1 4.3-17.9 3.7-25.3-1.7s-11.2-14.5-9.7-23.5l26.2-155.6L31.1 218.2c-6.5-6.4-8.7-15.9-5.9-24.5s10.3-14.9 19.3-16.3l153.2-22.6l68.6-141.3C270.4 5.2 278.7 0 287.9 0m0 79l-52.5 108.2c-3.5 7.1-10.2 12.1-18.1 13.3L99 217.9l85.9 85.1c5.5 5.5 8.1 13.3 6.8 21l-20.3 119.7l105.2-56.2c7.1-3.8 15.6-3.8 22.6 0l105.2 56.2l-20.2-119.6c-1.3-7.7 1.2-15.5 6.8-21l85.9-85.1l-118.3-17.5c-7.8-1.2-14.6-6.1-18.1-13.3z" />';
    starElement.appendChild(btnEmptySvg);
    starElementButton.appendChild(starElement);
    starElementButton.addEventListener("click", () => {
      userRatings.set(movieId, i);
      modifyRowRatings(movieId);
    });
    starButtons.push(starElementButton);
  }
  return starButtons;
}

function modifyRowRatings(movieId) {
  const row = document.getElementById(`movie-${movieId}`);
  const userRatingCell = row.children[4];
  userRatingCell.textContent = "";
  const userRatingValue = userRatings.get(movieId);
  const userStarElements = createStarRatingElements(userRatingValue);
  userStarElements.forEach((star) => userRatingCell.appendChild(star));
}

async function displayMovies(movies, page = 1) {
  const moviesTableBody = document.getElementById("movies-table-body");
  moviesTableBody.textContent = "";
  for (const movie of movies.slice((page - 1) * 10, page * 10)) {
    const lastParenIndex = movie.title.lastIndexOf("(");
    let releaseYear = "-";
    let movieTitle = movie.title;
    if (lastParenIndex !== -1) {
      releaseYear = movie.title.slice(lastParenIndex + 1).replace(")", "");
      movieTitle = movie.title.slice(0, lastParenIndex).trim();
    }

    const tableRow = document.createElement("tr");
    tableRow.id = `movie-${movie.movieId}`;

    const titleCell = document.createElement("th");
    titleCell.textContent = movieTitle;

    const releaseYearCell = document.createElement("th");
    releaseYearCell.textContent = releaseYear;

    const genresCell = document.createElement("th");
    genresCell.textContent = movie.genres.replace(/\|/g, ", ");

    let movieAverageRating;
    try {
      movieAverageRating = await getMovieAverageRating(movie.movieId);
    } catch (err) {
      console.error(
        "Failed to fetch ratings for movieId",
        movie.movieId,
        err.message || err,
      );
      movieAverageRating = null;
    }
    const averageRatingCell = document.createElement("th");
    if (!movieAverageRating) {
      averageRatingCell.textContent = "-";
    } else {
      const starElements = createStarRatingElements(movieAverageRating);
      starElements.forEach((star) => averageRatingCell.appendChild(star));
    }

    const userRating = document.createElement("th");
    if (userRatings.has(movie.movieId)) {
      const userRatingValue = userRatings.get(movie.movieId);
      const userStarElements = createStarRatingElements(userRatingValue);
      userStarElements.forEach((star) => userRating.appendChild(star));
    } else {
      const userRatingButtons = createUserRatingStarButtons(movie.movieId);
      userRatingButtons.forEach((button) => userRating.appendChild(button));
    }

    tableRow.appendChild(titleCell);
    tableRow.appendChild(releaseYearCell);
    tableRow.appendChild(genresCell);
    tableRow.appendChild(averageRatingCell);
    tableRow.appendChild(userRating);
    moviesTableBody.appendChild(tableRow);
  }
}

async function initialize() {
  try {
    loadedMovies = await getMovies();
    setPagination(loadedMovies);
    displayMovies(loadedMovies, page);
  } catch (err) {
    alert(err.message || "An error occurred while loading movies.");
  }
}

const prevButton = document.getElementById("prev-page-btn");
const nextButton = document.getElementById("next-page-btn");
const allMoviesButton = document.getElementById("all-movies-btn");
const personalizedRecommendationsButton = document.getElementById(
  "recommendations-btn",
);

const searchInput = document.getElementById("search-input");
const searchInputByTag = document.getElementById("search-input-by-tag");
const searchForm = document.getElementById("search-form");
const searchFormByTag = document.getElementById("search-form-by-tag");
const movieForm = document.getElementById("add-movie-form");

allMoviesButton.addEventListener("click", () => {
  searchMode = false;
  recommendationMode = false;
  searchInput.value = "";
  // ----------
  searchInputByTag.value = "";
  // ----------
  setPagination(loadedMovies);
  displayMovies(loadedMovies, page);
  document.getElementById("all-movies-btn").classList.add("active");
  document.getElementById("recommendations-btn").classList.remove("active");
});

personalizedRecommendationsButton.addEventListener("click", async () => {
  const userRatingsArray = Array.from(userRatings.entries()).map(
    ([movieId, rating]) => ({ movieId, rating }),
  );
  const response = await fetch(`${BASE_URL}/recommendations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ratings: userRatingsArray }),
  });
  const data = await response.json();
  if (response.ok) {
    searchMode = false;
    recommendationMode = true;
    searchInput.value = "";
    searchInputByTag.value = "";
    recommendationResults = data.recommendations;
    setPagination(recommendationResults);
    displayMovies(recommendationResults, page);
    allMoviesButton.classList.remove("active");
    personalizedRecommendationsButton.classList.add("active");
  } else {
    alert(`${data.detail}`);
  }
});

prevButton.addEventListener("click", () => {
  if (page > 1) {
    page--;
    if (page === 1) prevButton.disabled = true;
    if (page === totalPages - 1) nextButton.disabled = false;
    displayMovies(
      recommendationMode
        ? recommendationResults
        : searchMode
          ? searchResults
          : loadedMovies,
      page,
    );
  }
});

nextButton.addEventListener("click", () => {
  if (page < totalPages) {
    if (page === 1) prevButton.disabled = false;
    if (page === totalPages - 1) nextButton.disabled = true;
    page++;

    displayMovies(
      recommendationMode
        ? recommendationResults
        : searchMode
          ? searchResults
          : loadedMovies,
      page,
    );
  }
});

searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const searchTerm = document.getElementById("search-input").value;

  try {
    searchResults = await getMovies(searchTerm);
    searchMode = true;
    if (recommendationMode) {
      recommendationMode = false;
      personalizedRecommendationsButton.classList.remove("active");
    } else allMoviesButton.classList.remove("active");
    setPagination(searchResults);
    displayMovies(searchResults, page);
  } catch (err) {
    alert(err.message || "Search failed due to an API error.");
  }
});

searchFormByTag.addEventListener("submit", async (event) => {
  event.preventDefault();
  const searchTerm = document.getElementById("search-input-by-tag").value;

  try {
    searchResults = await getMoviesByTag(searchTerm);
    searchMode = true;
    if (recommendationMode) {
      recommendationMode = false;
      personalizedRecommendationsButton.classList.remove("active");
    } else allMoviesButton.classList.remove("active");
    setPagination(searchResults);
    displayMovies(searchResults, page);
  } catch (err) {
    alert(err.message || "Search failed due to an API error.");
  }
});

movieForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  let movieTitle = document.getElementById("movie-title").value.trim();
  const releaseYear = document.getElementById("release-year").value.trim();
  const rawGenreValue = document.getElementById("genre").value;
  if (rawGenreValue.trim() === "") {
    alert("Please provide at least one genre.");
    return;
  }

  if (rawGenreValue.includes(",")) {
    alert('Please use "|" to separate multiple genres (e.g. Action|Comedy).');
    return;
  }

  const genresArray = rawGenreValue
    .split("|")
    .map((g) => g.trim())
    .filter((g) => g.length > 2);
  if (genresArray.length === 0) {
    alert("Please provide at least one valid genre.");
    return;
  }

  const uniqueGenres = [...new Set(genresArray)];
  const genre = uniqueGenres.join("|");

  if (!movieTitle || !releaseYear || !genre) {
    alert("Please fill out all fields before submitting.");
    return;
  }

  movieTitle = `${movieTitle} (${releaseYear})`;

  const response = await fetch(`${BASE_URL}/movies`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ title: movieTitle, genres: genre }),
  });
  if (response.ok) {
    alert("Movie added successfully!");
    movieForm.reset();
    loadedMovies = await getMovies();
  } else {
    const errorMessage = await response.json();
    alert(`${errorMessage.detail}`);
  }
});

initialize();
