// ================= GLOBAL VARIABLES =================
let currentUser;
let editingReportIndex = null;
let editingActivityIndex = null;
let editingCommunityIndex = null;

// ================= PASSWORD TOGGLE =================
document.addEventListener("DOMContentLoaded", function () {
    const toggleButtons = document.querySelectorAll(".password-toggle");

    toggleButtons.forEach(btn => {
        btn.addEventListener("click", function() {
            const fieldId = btn.getAttribute("data-target");
            const input = document.getElementById(fieldId);
            if (!input) return;

            if (input.type === "password") {
                input.type = "text";
                btn.textContent = "👁‍";
            } else {
                input.type = "password";
                btn.textContent = "👁";
            }
        });
    });
});

// ================= LOGIN FUNCTION =================
function loginUser(e) {
    e.preventDefault(); // prevent form from submitting normally

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    let users = JSON.parse(localStorage.getItem("users")) || [];

    // Find user with matching email and password
    const user = users.find(u => u.email === email && u.password === password);

    if (!user) {
        alert("❌ Invalid email or password!");
        return;
    }

    // Save logged in user
    localStorage.setItem("loggedIn", user.email);

    // Redirect to dashboard
    window.location.href = "dashboard.html";
}
// ================= DARK MODE =================
function toggleDarkMode() {
    document.body.classList.toggle("dark-mode");
    localStorage.setItem("darkMode", document.body.classList.contains("dark-mode"));
}

function loadDarkModePreference() {
    let isDark = localStorage.getItem("darkMode") === "true";
    if (isDark) document.body.classList.add("dark-mode");
}

// ================= REGISTER =================
function registerUser(e) {
    e.preventDefault();
    
    let users = JSON.parse(localStorage.getItem("users")) || [];
    let name = document.getElementById("username").value.trim();
    let email = document.getElementById("email").value.trim();
    let password = document.getElementById("password").value;

    if (!name || !email || !password) {
        alert("⚠️ Please fill in all fields!");
        return;
    }

    if (users.some(u => u.email === email)) {
        alert("❌ Email already registered!");
        return;
    }

    users.push({ 
        name, 
        email, 
        password, 
        ecoScore: 0,
        date: new Date().toLocaleDateString()
    });
    
    localStorage.setItem("users", JSON.stringify(users));
    localStorage.setItem("loggedIn", email);

    // ✅ CLEAN SUCCESS MESSAGE
    alert("✅ Successfully registered!");

    // ✅ CLEAR FORM
    e.target.reset();

    // ✅ REDIRECT (same as login)
    window.location.href = "dashboard.html";
}

// ================= LOGIN CHECK =================
function checkLogin() {
    let logged = localStorage.getItem("loggedIn");
    if (!logged && !location.href.includes("login.html") && !location.href.includes("register.html")) {
        window.location.href = "login.html";
        return;
    }
    
    let users = JSON.parse(localStorage.getItem("users")) || [];
    currentUser = users.find(u => u.email === logged);
    
    if (currentUser && document.getElementById("userName")) {
        document.getElementById("userName").innerText = "Hello, " + currentUser.name;
    }
}

// ================= LOGOUT =================
function logout() {
    localStorage.removeItem("loggedIn");
    localStorage.removeItem("editingReportIndex");
    localStorage.removeItem("editingActivityIndex");
    localStorage.removeItem("editingCommunityIndex");
    window.location.href = "login.html";
}

// ================= DASHBOARD =================
function loadDashboard() {
    checkLogin();
    loadDarkModePreference();
    let reports = JSON.parse(localStorage.getItem("reports")) || [];
    let activities = JSON.parse(localStorage.getItem("activities")) || [];
    let posts = JSON.parse(localStorage.getItem("posts")) || [];

    if (document.getElementById("reportCount"))
        document.getElementById("reportCount").innerText = reports.length;
    if (document.getElementById("activityCount"))
        document.getElementById("activityCount").innerText = activities.length;
    if (document.getElementById("postCount"))
        document.getElementById("postCount").innerText = posts.length;
}

// ================= UPDATE SCORE =================
function updateScore(points) {
    let users = JSON.parse(localStorage.getItem("users")) || [];
    let index = users.findIndex(u => u.email === currentUser.email);
    if (index !== -1) {
        users[index].ecoScore = (users[index].ecoScore || 0) + points;
        localStorage.setItem("users", JSON.stringify(users));
    }
}

// ================= IMAGE PREVIEW =================
function previewImage(inputId, previewId) {
    const input = document.getElementById(inputId);
    const preview = document.getElementById(previewId);
    
    if (input && preview && input.files && input.files[0]) {
        const file = input.files[0];
        const reader = new FileReader();
        reader.onload = function(e) {
            preview.src = e.target.result;
            preview.style.display = "block";
        };
        reader.readAsDataURL(file);
    } else if (preview) {
        preview.style.display = "none";
        preview.src = "";
    }
}

// ================= SUBMIT REPORT =================
function submitReport(e) {
    e.preventDefault();
    checkLogin();
    if (!currentUser) { 
        alert("User not logged in!"); 
        return; 
    }

    let reports = JSON.parse(localStorage.getItem("reports")) || [];
    const type = document.getElementById("issueType").value;
    const location = document.getElementById("issueLocation").value;
    const desc = document.getElementById("issueDesc").value;
    const imageFile = document.getElementById("issueImage")?.files[0];

    const isEditing = editingReportIndex !== null;

    let reportData = {
        user: currentUser.name, 
        type,
        location,
        desc,
        date: new Date().toLocaleDateString(),
        replies: [],
        image: "" // default empty string to prevent broken images
    };

    if (imageFile) {
        const reader = new FileReader();
        reader.onload = function(e) {
            reportData.image = e.target.result; // store data URL
            saveReport(reportData, isEditing);
        };
        reader.readAsDataURL(imageFile);
    } else if (isEditing) {
        // If editing and no new image, keep existing image
        const existingReports = JSON.parse(localStorage.getItem("reports")) || [];
        if (existingReports[editingReportIndex]?.image) {
            reportData.image = existingReports[editingReportIndex].image;
        }
        saveReport(reportData, isEditing);
    } else {
        saveReport(reportData, isEditing);
    }

    function saveReport(data, isEditing) {
        if (isEditing) {
            reports[editingReportIndex] = { ...reports[editingReportIndex], ...data };
            editingReportIndex = null;
            localStorage.removeItem("editingReportIndex");
            alert("✅ Report updated successfully!");
        } else {
            reports.push(data);
            updateScore(5);
            alert("✅ Report submitted successfully!");
        }

        localStorage.setItem("reports", JSON.stringify(reports));

        e.target.reset();
        const preview = document.getElementById("imagePreview");
        if (preview) {
            preview.style.display = "none";
            preview.src = "";
        }

        if (typeof loadReportList === 'function') loadReportList();
    }
}
// ================= SUBMIT ACTIVITY =================
function submitActivity(e) {
    e.preventDefault();
    checkLogin();
    if (!currentUser) { 
        alert("User not logged in!"); 
        return; 
    }

    let activities = JSON.parse(localStorage.getItem("activities")) || [];
    const title = document.getElementById("activityTitle").value;
    const desc = document.getElementById("activityDesc").value;
    const imageFile = document.getElementById("activityImage")?.files[0];

    const isEditing = editingActivityIndex !== null;

    let activityData = {
        title,
        desc,
        user: currentUser.name,
        date: new Date().toLocaleDateString(),
        replies: []
    };

    if (imageFile) {
        const reader = new FileReader();
        reader.onload = function(e) {
            activityData.image = e.target.result;
            saveActivity(activityData, isEditing);
        };
        reader.readAsDataURL(imageFile);
    } else {
        activityData.image = null;
        saveActivity(activityData, isEditing);
    }

    function saveActivity(data, isEditing) {
        if (isEditing) {
            activities[editingActivityIndex] = { ...activities[editingActivityIndex], ...data };
            editingActivityIndex = null;
            localStorage.removeItem("editingActivityIndex");
            alert("✅ Activity updated!");
        } else {
            activities.push(data);
            updateScore(2);
            alert("✅ Activity submitted!");
        }

        localStorage.setItem("activities", JSON.stringify(activities));
        e.target.reset();
        const preview = document.getElementById("activityImagePreview");
        if (preview) {
            preview.style.display = "none";
            preview.src = "";
        }

        if (typeof loadActivityList === 'function') loadActivityList();
    }
}
function submitCommunity(e) {
    e.preventDefault(); // prevent default form submit

    if (!currentUser) { 
        alert("User not logged in!");
        return;
    }

    let posts = JSON.parse(localStorage.getItem("posts")) || [];
    const textInput = document.getElementById("communityText").value;
    const imageFile = document.getElementById("communityImage")?.files[0];

    const isEditing = editingCommunityIndex !== null;

    let postData = {
        user: currentUser.name, // <-- current user only
        text: textInput,
        image: "", // default empty string
        date: new Date().toLocaleString(),
        replies: []
    };

    if (imageFile) {
        const reader = new FileReader();
        reader.onload = function(e) {
            postData.image = e.target.result; // store image as data URL
            saveCommunityPost(postData, isEditing);
        };
        reader.readAsDataURL(imageFile);
    } else if (isEditing) {
        if (posts[editingCommunityIndex]?.image) {
            postData.image = posts[editingCommunityIndex].image;
        }
        saveCommunityPost(postData, isEditing);
    } else {
        saveCommunityPost(postData, isEditing);
    }

    function saveCommunityPost(data, isEditing) {
        if (isEditing) {
            posts[editingCommunityIndex] = { ...posts[editingCommunityIndex], ...data };
            editingCommunityIndex = null;
            localStorage.removeItem("editingCommunityIndex");
            alert("✅ Post updated successfully!");
        } else {
            posts.push(data);
            alert("✅ Post submitted successfully!");
        }

        localStorage.setItem("posts", JSON.stringify(posts));

        // Reset form
        const form = document.getElementById("communityForm");
        if (form) form.reset();

        const preview = document.getElementById("communityImagePreview");
        if (preview) {
            preview.style.display = "none";
            preview.src = "";
        }

        // Reload the list
        if (typeof loadCommunityList === "function") loadCommunityList();
    }
}



// ================= PREFILL EDIT FORM =================
function prefillEditForm() {
    checkLogin();
    loadDarkModePreference();

    const isEditMode = window.location.search.includes("edit=true");

    let rIdx = localStorage.getItem("editingReportIndex");
    let aIdx = localStorage.getItem("editingActivityIndex");
    let cIdx = localStorage.getItem("editingCommunityIndex");

    // ================= REPORT =================
    const reportForm = document.getElementById("issueForm");
    if (reportForm) {

        if (isEditMode && rIdx !== null && !isNaN(rIdx)) {
            let reports = JSON.parse(localStorage.getItem("reports")) || [];
            editingReportIndex = parseInt(rIdx, 10);

            let r = reports[editingReportIndex];
            if (r) {
                document.getElementById("issueType").value = r.type || "";
                document.getElementById("issueLocation").value = r.location || "";
                document.getElementById("issueDesc").value = r.desc || "";

                const preview = document.getElementById("imagePreview");
                if (r.image && preview) {
                    preview.src = r.image;
                    preview.style.display = "block";
                }
            }

        } else {
            // ✅ ALWAYS CLEAR if NOT edit mode
            editingReportIndex = null;
            localStorage.removeItem("editingReportIndex");

            reportForm.reset();

            const preview = document.getElementById("imagePreview");
            if (preview) {
                preview.style.display = "none";
                preview.src = "";
            }
        }
    }

    // ================= ACTIVITY =================
    const activityForm = document.getElementById("activityForm");
    if (activityForm) {

        if (isEditMode && aIdx !== null && !isNaN(aIdx)) {
            let activities = JSON.parse(localStorage.getItem("activities")) || [];
            editingActivityIndex = parseInt(aIdx, 10);

            let a = activities[editingActivityIndex];
            if (a) {
                document.getElementById("activityTitle").value = a.title || "";
                document.getElementById("activityDesc").value = a.desc || "";

                const preview = document.getElementById("activityImagePreview");
                if (a.image && preview) {
                    preview.src = a.image;
                    preview.style.display = "block";
                }
            }

        } else {
            editingActivityIndex = null;
            localStorage.removeItem("editingActivityIndex");

            activityForm.reset();

            const preview = document.getElementById("activityImagePreview");
            if (preview) {
                preview.style.display = "none";
                preview.src = "";
            }
        }
    }

    // ================= COMMUNITY =================
    const communityForm = document.getElementById("communityForm");
    if (communityForm) {

        if (isEditMode && cIdx !== null && !isNaN(cIdx)) {
            let posts = JSON.parse(localStorage.getItem("posts")) || [];
            editingCommunityIndex = parseInt(cIdx, 10);

            let p = posts[editingCommunityIndex];
            if (p) {
                document.getElementById("communityText").value = p.text || "";

                const preview = document.getElementById("communityImagePreview");
                if (p.image && preview) {
                    preview.src = p.image;
                    preview.style.display = "block";
                }
            }

        } else {
            editingCommunityIndex = null;
            localStorage.removeItem("editingCommunityIndex");

            communityForm.reset();

            const preview = document.getElementById("communityImagePreview");
            if (preview) {
                preview.style.display = "none";
                preview.src = "";
            }
        }
    }
}
// ================= LOAD ON DOM READY =================
document.addEventListener("DOMContentLoaded", function() {
    prefillEditForm();
    if (typeof loadReportList === 'function') loadReportList();
    if (typeof loadActivityList === 'function') loadActivityList();
    if (typeof loadCommunityList === 'function') loadCommunityList();
});

// ================= LIST FUNCTIONS (with images) =================
function loadReportList() {
    let reports = JSON.parse(localStorage.getItem("reports")) || [];
    let container = document.getElementById("reportList");
    if (!container) return;
    container.innerHTML = "";

    reports.forEach((r, i) => {
        container.innerHTML += `
        <div class="report-item">
            <input type="checkbox" class="report-select" value="${i}">
            <strong>${r.type}</strong> | ${r.location} | ${r.date}
            <p>${r.desc}</p>
            ${r.image && r.image !== "" ? `<img src="${r.image}" style="max-width:150px; display:block; margin-top:5px;">` : ""}
            <button onclick="editReport(${i})">Edit</button>
            <button onclick="deleteItem('report',${i})">Delete</button>
            <button onclick="toggleReplyBox('report',${i})">Reply</button>
            <button onclick="toggleReplies('report',${i})">View Replies (${(r.replies||[]).length})</button>
            <div id="replyBox-report-${i}" style="display:none">
                <input type="text" id="replyInput-report-${i}" placeholder="Write reply">
                <button onclick="sendReply('report',${i})">Send</button>
            </div>
            <div id="replies-report-${i}" style="display:none">
                ${(r.replies||[]).map(rep=>`<p><strong>${rep.user}:</strong> ${rep.text}</p>`).join("")}
            </div>
        </div>`;
    });

    // Setup multi-select / delete
    setupDeleteSelected("report");
}

function loadActivityList(){
    let activities = JSON.parse(localStorage.getItem("activities")) || [];
    let container = document.getElementById("activityList");
    if(!container) return;
    container.innerHTML = "";

    activities.forEach((a,i)=>{
        container.innerHTML += `
        <div class="activity-item">
            <input type="checkbox" class="activity-select" value="${i}">
            <strong>${a.user}</strong> | ${a.date}
            <p>${a.title}</p>
            <p>${a.desc}</p>
            ${a.image ? `<img src="${a.image}">` : ""}
            <button onclick="editActivity(${i})">Edit</button>
            <button onclick="deleteItem('activity',${i})">Delete</button>
            <button onclick="toggleReplyBox('activity',${i})">Reply</button>
            <button onclick="toggleReplies('activity',${i})">View Replies (${(a.replies||[]).length})</button>
            <div id="replyBox-activity-${i}" class="reply-box" style="display:none">
                <input type="text" id="replyInput-activity-${i}" placeholder="Write reply">
                <button onclick="sendReply('activity',${i})">Send</button>
            </div>
            <div id="replies-activity-${i}" class="replies" style="display:none">
                ${(a.replies||[]).map(rep=>`<p><strong>${rep.user}:</strong> ${rep.text}</p>`).join("")}
            </div>
        </div>`;
    });

    setupDeleteSelected("activity");
}
function loadCommunityList(){
    let posts = JSON.parse(localStorage.getItem("posts")) || [];
    let container = document.getElementById("communityList");
    if(!container) return;
    container.innerHTML = "";
    posts.forEach((p,i)=>{
        container.innerHTML+=`
        <div class="post-item">
            <input type="checkbox" class="community-select" value="${i}">
            <strong>${p.user}</strong> | ${p.date}
            <p>${p.text}</p>
            <button onclick="editCommunity(${i})">Edit</button>
            <button onclick="deleteItem('community',${i})">Delete</button>
            <button onclick="toggleReplyBox('community',${i})">Reply</button>
            <button onclick="toggleReplies('community',${i})">View Replies (${(p.replies||[]).length})</button>
            <div id="replyBox-community-${i}" style="display:none">
                <input type="text" id="replyInput-community-${i}">
                <button onclick="sendReply('community',${i})">Send</button>
            </div>
            <div id="replies-community-${i}" style="display:none">
                ${(p.replies||[]).map(rep=>`<p><strong>${rep.user}:</strong> ${rep.text}</p>`).join("")}
            </div>
        </div>`;
    });
    setupDeleteSelected("community");
}

// ================= EDIT FUNCTIONS =================
// ================= FIXED EDIT FUNCTIONS =================
function editReport(i) {
    console.log("✏️ CLICKED EDIT REPORT:", i);
    localStorage.setItem("editingReportIndex", i);
    console.log("💾 SAVED editingReportIndex:", localStorage.getItem("editingReportIndex"));
    window.location.href = "report.html?edit=true"; // 👈 YOUR FORM PAGE
}

function editActivity(i) {
    console.log("✏️ CLICKED EDIT ACTIVITY:", i);
    localStorage.setItem("editingActivityIndex", i);
    console.log("💾 SAVED editingActivityIndex:", localStorage.getItem("editingActivityIndex"));
   window.location.href = "activity.html?edit=true";  // 👈 YOUR FORM PAGE
}

function editCommunity(i) {
    console.log("✏️ CLICKED EDIT COMMUNITY:", i);
    localStorage.setItem("editingCommunityIndex", i);
    console.log("💾 SAVED editingCommunityIndex:", localStorage.getItem("editingCommunityIndex"));
   window.location.href = "community.html?edit=true"; // 👈 YOUR FORM PAGE
}
document.addEventListener("DOMContentLoaded", function () {
    const form = document.getElementById("registerForm");
    if (form) {
        form.addEventListener("submit", registerUser);
    }
});
function showPopup(message, color) {
    const popup = document.getElementById("popup");
    popup.innerText = message;
    popup.style.background = color;
    popup.style.display = "block";

    setTimeout(() => {
        popup.style.display = "none";
    }, 2000);
}
// ================= DELETE ITEM =================
function deleteItem(type, index) {
    let itemsKey = type === 'report' ? 'reports' : type === 'activity' ? 'activities' : 'posts';
    let items = JSON.parse(localStorage.getItem(itemsKey)) || [];
    if (!items[index]) return;

    if (confirm("❌ Are you sure you want to delete this item?")) {
        items.splice(index, 1);
        localStorage.setItem(itemsKey, JSON.stringify(items));

        // Refresh list
        if (type === 'report') loadReportList();
        else if (type === 'activity') loadActivityList();
        else if (type === 'community') loadCommunityList();
    }
}

// ================= TOGGLE REPLY BOX =================
function toggleReplyBox(type, index) {
    const box = document.getElementById(`replyBox-${type}-${index}`);
    if (!box) return;
    box.style.display = box.style.display === "block" ? "none" : "block";
}

// ================= TOGGLE VIEW REPLIES =================
function toggleReplies(type, index) {
    const replies = document.getElementById(`replies-${type}-${index}`);
    if (!replies) return;
    replies.style.display = replies.style.display === "block" ? "none" : "block";
}

// ================= SEND REPLY =================
function sendReply(type, index) {
    const input = document.getElementById(`replyInput-${type}-${index}`);
    if (!input || !input.value.trim()) return alert("⚠️ Please enter a reply!");

    const itemsKey = type === 'report' ? 'reports' : type === 'activity' ? 'activities' : 'posts';
    let items = JSON.parse(localStorage.getItem(itemsKey)) || [];
    let item = items[index];
    if (!item) return;

    if (!item.replies) item.replies = [];
    item.replies.push({ user: currentUser.name, text: input.value.trim() });

    localStorage.setItem(itemsKey, JSON.stringify(items));
    input.value = "";

    // Refresh list so replies count updates
    if (type === 'report') loadReportList();
    else if (type === 'activity') loadActivityList();
    else if (type === 'community') loadCommunityList();
}

// ================= SETUP DELETE SELECTED + SELECT ALL (HIDDEN UNTIL MULTI-SELECT) =================
function setupDeleteSelected(type) {
    const containerId = type === 'report' ? 'reportList' : type === 'activity' ? 'activityList' : 'communityList';
    const container = document.getElementById(containerId);
    if (!container) return;

    // Create controls div if not exist
    let controlDiv = document.getElementById(`controls-${type}`);
    if (!controlDiv) {
        controlDiv = document.createElement('div');
        controlDiv.id = `controls-${type}`;
        controlDiv.style.marginBottom = "10px";
        controlDiv.style.display = "none"; // hidden until multi-select
        controlDiv.innerHTML = `
            <input type="checkbox" id="selectAll-${type}"> Select All
            <button id="deleteSelected-${type}" style="margin-left:5px;">Delete Selected</button>
        `;
        container.parentNode.insertBefore(controlDiv, container);
    }

    const selectAllCheckbox = document.getElementById(`selectAll-${type}`);
    const deleteSelectedBtn = document.getElementById(`deleteSelected-${type}`);

    // Show controls only when any item is selected
    const itemCheckboxes = container.querySelectorAll(`.${type}-select`);
    itemCheckboxes.forEach(cb => {
        cb.onchange = function() {
            const anyChecked = Array.from(container.querySelectorAll(`.${type}-select:checked`)).length > 0;
            controlDiv.style.display = anyChecked ? "block" : "none";
        };
    });

    // Select All toggles all item checkboxes
    selectAllCheckbox.onchange = function() {
        const checkboxes = container.querySelectorAll(`.${type}-select`);
        checkboxes.forEach(cb => cb.checked = selectAllCheckbox.checked);
        controlDiv.style.display = selectAllCheckbox.checked ? "block" : "none";
    };

    // Delete Selected button
    deleteSelectedBtn.onclick = function() {
        const selected = Array.from(container.querySelectorAll(`.${type}-select:checked`)).map(cb => parseInt(cb.value));
        if (!selected.length) return alert("⚠️ No items selected!");
        if (!confirm("❌ Are you sure you want to delete the selected items?")) return;

        let itemsKey = type === 'report' ? 'reports' : type === 'activity' ? 'activities' : 'posts';
        let items = JSON.parse(localStorage.getItem(itemsKey)) || [];
        selected.sort((a,b) => b - a).forEach(i => items.splice(i,1));
        localStorage.setItem(itemsKey, JSON.stringify(items));

        // Refresh list
        if (type === 'report') loadReportList();
        else if (type === 'activity') loadActivityList();
        else if (type === 'community') loadCommunityList();

        alert("✅ Selected items deleted!");
    };
}

// ================= INITIALIZE INTERACTIVE LISTS =================
function initInteractiveLists() {
    ['report','activity','community'].forEach(type => setupDeleteSelected(type));
}

// Call this after each loadXXXList() in your DOMContentLoaded or after submitting forms
document.addEventListener("DOMContentLoaded", function() {
    initInteractiveLists();
});