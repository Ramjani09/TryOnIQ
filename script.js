const homeScreen = document.getElementById("home");
const uploadScreen = document.getElementById("uploadScreen");
const analysisScreen = document.getElementById("analysisScreen");
const recommendationScreen = document.getElementById("recommendationScreen");
const tryonScreen = document.getElementById("tryonScreen");
const accessoryScreen = document.getElementById("accessoryScreen");
const finalScreen = document.getElementById("finalScreen");

const startButton = document.getElementById("startButton");
const photoInput = document.getElementById("photoInput");
const photoPreview = document.getElementById("photoPreview");
const continueButton = document.getElementById("continueButton");

let uploadedPhoto = "";
let selectedOutfit = "";
let selectedAccessory = "";

function showScreen(screen) {

    document.querySelectorAll(".screen").forEach(function(section) {
        section.classList.remove("active");
    });

    screen.classList.add("active");
}


startButton.addEventListener("click", function() {

    showScreen(uploadScreen);

});


photoInput.addEventListener("change", function(event) {

    const file = event.target.files[0];

    if (!file) {
        return;
    }

    const reader = new FileReader();

    reader.onload = function(e) {

        uploadedPhoto = e.target.result;

        photoPreview.src = uploadedPhoto;
        photoPreview.style.display = "block";

        continueButton.style.display = "inline-block";
    };

    reader.readAsDataURL(file);

});


continueButton.addEventListener("click", function() {

    showScreen(analysisScreen);

    setTimeout(function() {

        showScreen(recommendationScreen);

    }, 2000);

});
const outfitButtons = document.querySelectorAll(".try-btn");
const selectedOutfitText = document.getElementById("selectedOutfit");
const tryonPhoto = document.getElementById("tryonPhoto");

outfitButtons.forEach(function(button) {

    button.addEventListener("click", function() {

        selectedOutfit = button.dataset.outfit;

        selectedOutfitText.textContent =
            "Selected outfit: " + selectedOutfit;

        tryonPhoto.src = uploadedPhoto;

        showScreen(tryonScreen);

    });

});
const accessoryButton = document.getElementById("accessoryButton");
const accessoryButtons = document.querySelectorAll(".accessory-btn");
const selectedAccessoryText =
    document.getElementById("selectedAccessory");

accessoryButton.addEventListener("click", function() {

    showScreen(accessoryScreen);

});


accessoryButtons.forEach(function(button) {

    button.addEventListener("click", function() {

        accessoryButtons.forEach(function(item) {
            item.classList.remove("selected");
        });

        button.classList.add("selected");

        selectedAccessory = button.dataset.accessory;

        selectedAccessoryText.textContent =
            "Selected accessory: " + selectedAccessory;

    });

});
const finalLookButton =
    document.getElementById("finalLookButton");

const finalPhoto =
    document.getElementById("finalPhoto");

const finalOutfit =
    document.getElementById("finalOutfit");

const finalAccessory =
    document.getElementById("finalAccessory");


finalLookButton.addEventListener("click", function() {

    finalPhoto.src = uploadedPhoto;

    finalOutfit.textContent =
        "Outfit: " + selectedOutfit;

    finalAccessory.textContent =
        "Accessory: " +
        (selectedAccessory || "No accessory selected");

    showScreen(finalScreen);

});
const deleteButton =
    document.getElementById("deleteButton");


deleteButton.addEventListener("click", function() {

    uploadedPhoto = "";

    photoInput.value = "";

    photoPreview.src = "";

    photoPreview.style.display = "none";

    continueButton.style.display = "none";

    alert("Your photo has been removed from this session.");

    showScreen(homeScreen);

});
const restartButton =
    document.getElementById("restartButton");


restartButton.addEventListener("click", function() {

    selectedOutfit = "";
    selectedAccessory = "";

    selectedOutfitText.textContent =
        "Selected outfit will appear here.";

    selectedAccessoryText.textContent =
        "No accessory selected.";

    showScreen(recommendationScreen);

});
function showRecommendations(skinTone, bodyType, style) {
    const results = getRecommendations(skinTone, bodyType, style);

    const list = document.getElementById("recommendation-list");

    list.innerHTML = "";

    if (results.length === 0) {
        list.innerHTML = "<p>No matching outfits found.</p>";
        return;
    }

    results.forEach(item => {
        const card = document.createElement("div");

        card.innerHTML = `
            <h3>${item.name}</h3>
            <p>Category: ${item.category}</p>
            <p>Color: ${item.color}</p>
            <p>Style: ${item.style}</p>
        `;

        list.appendChild(card);
    });
}

