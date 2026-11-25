
// MealMate - Recipe Finder Application

const API_URL = "https://www.themealdb.com/api/json/v1/1";

// HTML Elements
const searchInput = document.getElementById("searchInput");
const ingredientInput = document.getElementById("ingredientInput");

const searchButton = document.getElementById("searchButton");
const ingredientButton = document.getElementById("ingredientButton");
const randomButton = document.getElementById("randomButton");

const recipeContainer = document.getElementById("recipeContainer");
const favoritesContainer = document.getElementById("favoritesContainer");

const recipeModal = document.getElementById("recipeModal");
const recipeDetails = document.getElementById("recipeDetails");
const closeModal = document.getElementById("closeModal");

const resultsHeading = document.getElementById("resultsHeading");

// Load favourites from Local Storage
let favorites = JSON.parse(
    localStorage.getItem("mealmateFavorites")
) || [];


// Fetch recipes from API
async function fetchRecipes(endpoint) {

    try {
        recipeContainer.innerHTML = "<p>Loading recipes...</p>";

        const response = await fetch(`${API_URL}/${endpoint}`);

        if (!response.ok) {
            throw new Error("Unable to retrieve recipes.");
        }

        const data = await response.json();

        return data.meals || [];

    } catch (error) {

        console.error(error);

        recipeContainer.innerHTML =
            "<p>Something went wrong. Please try again.</p>";

        return [];
    }
}


// Display recipes
function displayRecipes(meals, container = recipeContainer) {

    container.innerHTML = "";

    if (!meals || meals.length === 0) {
        container.innerHTML = "<p>No recipes found.</p>";
        return;
    }

    meals.forEach(meal => {

        const card = document.createElement("div");

        card.className = "recipe-card";

        const isFavorite = favorites.some(
            item => item.idMeal === meal.idMeal
        );

        card.innerHTML = `
            <img src="${meal.strMealThumb}" alt="${meal.strMeal}">

            <div class="recipe-info">

                <h3>${meal.strMeal}</h3>

                <div class="recipe-actions">

                    <button class="view-btn">
                        View Recipe
                    </button>

                    <button class="favorite-btn">
                        ${isFavorite ? "Remove Favorite" : "Add Favorite"}
                    </button>

                </div>

            </div>
        `;

        card.querySelector(".view-btn").addEventListener(
            "click",
            () => showRecipeDetails(meal.idMeal)
        );

        card.querySelector(".favorite-btn").addEventListener(
            "click",
            () => toggleFavorite(meal)
        );

        container.appendChild(card);
    });
}


// Search by recipe name
async function searchRecipes() {

    const query = searchInput.value.trim();

    if (!query) {
        alert("Please enter a recipe name.");
        return;
    }

    resultsHeading.textContent = `Results for "${query}"`;

    const meals = await fetchRecipes(
        `search.php?s=${encodeURIComponent(query)}`
    );

    displayRecipes(meals);
}


// Search by ingredient
async function searchByIngredient() {

    const ingredient = ingredientInput.value.trim();

    if (!ingredient) {
        alert("Please enter an ingredient.");
        return;
    }

    resultsHeading.textContent = `Recipes containing "${ingredient}"`;

    const meals = await fetchRecipes(
        `filter.php?i=${encodeURIComponent(ingredient)}`
    );

    // Ingredient endpoint returns limited meal information.
    // Fetch full details for each matching meal.
    const detailedMeals = await Promise.all(
        meals.slice(0, 12).map(async meal => {

            const response = await fetch(
                `${API_URL}/lookup.php?i=${meal.idMeal}`
            );

            const data = await response.json();

            return data.meals?.[0];
        })
    );

    displayRecipes(detailedMeals.filter(Boolean));
}


// Show recipe details
async function showRecipeDetails(id) {

    const meals = await fetchRecipes(`lookup.php?i=${id}`);

    const meal = meals[0];

    if (!meal) return;

    let ingredients = "";

    for (let i = 1; i <= 20; i++) {

        const ingredient = meal[`strIngredient${i}`];
        const measure = meal[`strMeasure${i}`];

        if (ingredient && ingredient.trim()) {

            ingredients += `
                <li>${measure || ""} ${ingredient}</li>
            `;
        }
    }

    recipeDetails.innerHTML = `
        <h2>${meal.strMeal}</h2>

        <img src="${meal.strMealThumb}" alt="${meal.strMeal}">

        <h3>Ingredients</h3>

        <ul>${ingredients}</ul>

        <h3>Instructions</h3>

        <p>${meal.strInstructions || "Instructions unavailable."}</p>
    `;

    recipeModal.classList.remove("hidden");
}


// Add or remove favourites
function toggleFavorite(meal) {

    const exists = favorites.some(
        item => item.idMeal === meal.idMeal
    );

    if (exists) {

        favorites = favorites.filter(
            item => item.idMeal !== meal.idMeal
        );

    } else {

        favorites.push(meal);
    }

    // Save favourites
    localStorage.setItem(
        "mealmateFavorites",
        JSON.stringify(favorites)
    );

    displayRecipes(favorites, favoritesContainer);

    // Refresh current results
    searchRecipesIfResultsVisible();
}


// Refresh results after a favourite changes
function searchRecipesIfResultsVisible() {

    // Re-render current results is handled by the next search.
    // Favourite status is refreshed when results are loaded again.
    displayRecipes(favorites, favoritesContainer);
}


// Load favourites
function loadFavorites() {
    displayRecipes(favorites, favoritesContainer);
}


// Random recipe
async function getRandomRecipe() {

    resultsHeading.textContent = "Today's Random Discovery";

    const meals = await fetchRecipes("random.php");

    displayRecipes(meals);
}


// Browse categories
async function browseCategory(category) {

    resultsHeading.textContent = `${category} Recipes`;

    const meals = await fetchRecipes(
        `filter.php?c=${encodeURIComponent(category)}`
    );

    // Load complete recipe details
    const detailedMeals = await Promise.all(
        meals.slice(0, 12).map(async meal => {

            const response = await fetch(
                `${API_URL}/lookup.php?i=${meal.idMeal}`
            );

            const data = await response.json();

            return data.meals?.[0];
        })
    );

    displayRecipes(detailedMeals.filter(Boolean));
}


// Event Listeners
searchButton.addEventListener("click", searchRecipes);

ingredientButton.addEventListener(
    "click",
    searchByIngredient
);

randomButton.addEventListener("click", getRandomRecipe);

searchInput.addEventListener("keydown", event => {
    if (event.key === "Enter") searchRecipes();
});

ingredientInput.addEventListener("keydown", event => {
    if (event.key === "Enter") searchByIngredient();
});

document.querySelectorAll(".category-btn").forEach(button => {

    button.addEventListener("click", () => {
        browseCategory(button.dataset.category);
    });

});

closeModal.addEventListener("click", () => {
    recipeModal.classList.add("hidden");
});

recipeModal.addEventListener("click", event => {

    if (event.target === recipeModal) {
        recipeModal.classList.add("hidden");
    }

});


// Initial page setup
loadFavorites();
getRandomRecipe();
