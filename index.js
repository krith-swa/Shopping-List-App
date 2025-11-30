import { initializeApp } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-app.js"
import { getDatabase, ref, push, onValue, remove } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-database.js"

const appSettings = {
    databaseURL: "" // YOUR FIREBASE DATABASE URL HERE
}

const app = initializeApp(appSettings);
const database = getDatabase(app);

const newListFormEl = document.getElementById("new-list-form");
let listNameEl = document.getElementById("list-field");
const newListBtnEl = document.getElementById("new-list-button");
const createListBtnEl = document.getElementById("create-button");

const chooseListBtnEl = document.getElementById("choose-list-button");
const chooseListOptionsEl = document.getElementById("choose-list-options");
const listMsgEl = document.getElementById("list-msg");

var listName = "default";
var prevListName = "default";

var listsInDB = ref(database);
var itemsInDB = ref(database, listName);

const listHeadEl = document.getElementById("list-head");
const itemEl = document.getElementById("item-field");
const quantEl = document.getElementById("quant-field");
const rstBtnEl = document.getElementById("rst-button");
const addBtnEl = document.getElementById("add-button");
const alertMsgEl = document.getElementById("alert-msg");
const shoppingListEl = document.getElementById("shopping-list");
const clrBtnEl = document.getElementById("clr-button");

var currentKeysArray = [];
var currentItemsArray = [];
var currentListsArray = [];

onValue(listsInDB, loadLists);
onValue(itemsInDB, loadData);

newListBtnEl.addEventListener("click", function() {
    if (newListFormEl.style.display == "none") {
        newListFormEl.style.display = "flex";
        clearField(listNameEl);
    }
    else {
        newListFormEl.style.display = "none";
    }
    clearEl(listMsgEl);
});

createListBtnEl.addEventListener("click", function() {
    listName = listNameEl.value;
    if (listName) {
        if (!currentListsArray.includes(listName)) {
            itemsInDB = ref(database, listName);
            listHeadEl.innerHTML = listName;
            clearField(listNameEl);
            newListFormEl.style.display = "none";

            //dummy insertion and deletion to create empty list in firebase
            currentItemsArray = [];
            push(itemsInDB, {"item": "dummy", "quantity": "none"});
        }
        else {
            listMsgEl.innerHTML = "List already exists!"
        }
    }
    onValue(itemsInDB, loadData);
});

chooseListBtnEl.addEventListener("click", function() {
    if (chooseListOptionsEl.style.display == "none") {
        chooseListOptionsEl.style.display = "flex";
    }
    else {
        chooseListOptionsEl.style.display = "none";
    }
    clearEl(listMsgEl);
});

rstBtnEl.addEventListener("click", function() {
    clearField(itemEl);
    clearField(quantEl);
    clearEl(alertMsgEl);
    closeListOptions();
});

addBtnEl.addEventListener("click", function() {
    closeListOptions();

    let itemValue = itemEl.value.toLowerCase();
    let quantValue = quantEl.value;
    
    if (itemValue) {
        if (!quantValue) {
            quantValue = "-";
        }
        if (!currentItemsArray.includes(itemValue)) {
            push(itemsInDB, {"item": itemValue, "quantity": quantValue});
            clearField(itemEl);
            clearField(quantEl);
        }
        else {
            alertMsgEl.innerHTML = "Item already in list!";
        }
    }
});

clrBtnEl.addEventListener("click", function() {
    let itemLocInDB = ref(database, listName);
    remove(itemLocInDB);
    clearEl(shoppingListEl);
    clearEl(alertMsgEl);
    closeListOptions();
    currentItemsArray = [];
});

function loadLists(snapshot) {
    if (!snapshot.exists()) {
        clearEl(chooseListOptionsEl);
        chooseListOptionsEl.style.display = "none";
        listMsgEl.innerHTML = "No lists found!";
    }
    else {
        clearEl(alertMsgEl);
        clearEl(listMsgEl);

        let listsArray = Object.keys(snapshot.val());
        listsArray.sort(function(list1, list2) {
            return (list1.localeCompare(list2));
        });
    
        clearEl(chooseListOptionsEl);
        for (let i=0; i<listsArray.length; i++) {
            let currentItem = listsArray[i];
            appendTextItemToList(chooseListOptionsEl, currentItem);
        }

        currentListsArray = listsArray;
    }
}

function loadData(snapshot) {
    if (!snapshot.exists()) {
        clearEl(shoppingListEl);
    }
    else {
        clearEl(alertMsgEl);

        let itemsArray = Object.entries(snapshot.val());
        itemsArray.sort(function(item1, item2) {
            let i1 = item1[1]["item"];
            let i2 = item2[1]["item"];
            return (i1.localeCompare(i2));
        });

        currentKeysArray = itemsArray.map(function(entry) {
            return entry[0];
        })

        currentItemsArray = itemsArray.map(function(entry) {
            return entry[1]["item"];
        })

        clearEl(shoppingListEl);
        for (let i=0; i<itemsArray.length; i++) {
            let currentItem = itemsArray[i];
            appendDictObjToList(shoppingListEl, currentItem);
        }
    }
}

function appendTextItemToList(listEl, item) {
    let newEl = document.createElement("li");
    newEl.textContent = item;
    listEl.append(newEl);

    var isDoubleClick = false;

    newEl.addEventListener("click", function(event) {
        if (isDoubleClick) {
            isDoubleClick = false;
            event.preventDefault();
            return;
        }

        prevListName = listName;

        listName = item;
        itemsInDB = ref(database, listName);
        onValue(itemsInDB, loadData);
        listHeadEl.innerHTML = listName;

        isDoubleClick = true;
        setTimeout(function() {
            isDoubleClick = false;
        }, 500);
    });

    newEl.addEventListener("dblclick", function() {
        let listLocInDB = ref(database, item);
        remove(listLocInDB);

        if (listName != prevListName) {
            listName = prevListName;
        }
        else {
            listName = "default";
        }
        
        itemsInDB = ref(database, listName);
        onValue(itemsInDB, loadData);
        listHeadEl.innerHTML = listName;
    });
}

function appendDictObjToList(listEl, item) {
    let itemKey = item[0];
    let itemValue = item[1];

    let newEl = document.createElement("li");

    let itemName = itemValue["item"];

    if (itemName != "dummy") {
        let itemQuant = itemValue["quantity"];
        let itemDetails = `${itemName}: ${itemQuant}`;

        newEl.textContent = itemDetails;
        listEl.append(newEl);

        newEl.addEventListener("dblclick", function() {
            let itemLocInDB = ref(database, `${listName}/${itemKey}`);
            remove(itemLocInDB);
            clearField(itemEl);
            clearField(quantEl);
            clearEl(alertMsgEl);
            clearEl(listMsgEl);
        })

        newEl.addEventListener("click", function() {
            itemEl.value = itemName;
            quantEl.value = itemQuant;
            addBtnEl.onclick = function() {
                if (itemEl.value == itemName) {
                    let itemLocInDB = ref(database, `${listName}/${itemKey}`);
                    remove(itemLocInDB);
                }
            }
            clearEl(alertMsgEl);
            clearEl(listMsgEl);
        })
    }
    else {
        if (currentItemsArray.length >= 2) {
            let dummyLocInDB = ref(database, `${listName}/${itemKey}`);
            remove(dummyLocInDB);
        }
    }
}

function clearEl(el) {
    el.innerHTML = "";
}

function clearField(fieldEl) {
    fieldEl.value = "";
}

function closeListOptions() {
    newListFormEl.style.display = "none";
    chooseListOptionsEl.style.display = "none";
    clearEl(listMsgEl);
}
