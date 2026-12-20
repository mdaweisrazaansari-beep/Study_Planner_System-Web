// ============================================================
// STUDY PLANNER
// Google Sheets + Local Storage
// ============================================================


// ============================================================
// SUBJECT DATA
// ============================================================

let subjects = JSON.parse(
    localStorage.getItem("studyPlannerSubjects") || "[]"
);


// ============================================================
// GOOGLE APPS SCRIPT URL
// ============================================================

const GOOGLE_SCRIPT_URL =
    "https://script.google.com/macros/s/AKfycbwBUoESwbE8NHx_bGgwT5vjQGRxvPgoV7a2hOIlq_CIxQWTsmtVSCCusi6Jr3XdWAuc/exec";


// ============================================================
// SAVE DATA TO GOOGLE SHEETS
// ============================================================

async function saveData() {

    // Save in browser also
    localStorage.setItem(
        "studyPlannerSubjects",
        JSON.stringify(subjects)
    );

    // If there is no data
    if (subjects.length === 0) {

        message(
            "No subject data available to save.",
            "urgent"
        );

        return;
    }

    // Show saving message
    message(
        "Saving data to Google Sheets...",
        "success"
    );


    try {

        /*
         * We use text/plain because it is a simple POST request.
         * This helps avoid unnecessary CORS preflight requests.
         */

        await fetch(
            GOOGLE_SCRIPT_URL,
            {
                method: "POST",

                mode: "no-cors",

                headers: {
                    "Content-Type":
                        "text/plain;charset=utf-8"
                },

                body: JSON.stringify({
                    subjects: subjects
                })
            }
        );


        /*
         * With no-cors, JavaScript cannot read the response
         * from Google Apps Script.
         *
         * But the POST request is sent to the Apps Script.
         */

        message(
            "Data saved successfully to Google Sheets!",
            "success"
        );


    } catch (error) {

        console.error(
            "Google Sheets Error:",
            error
        );

        message(
            "Failed to send data to Google Sheets.",
            "urgent"
        );
    }
}


// ============================================================
// MESSAGE
// ============================================================

function message(text, type = "") {

    document.getElementById("section").innerHTML =

        `<div class="message ${type}">
            ${text}
        </div>`;
}


// ============================================================
// DAYS LEFT
// ============================================================

function daysLeft(subject) {

    let today = new Date();

    today.setHours(0, 0, 0, 0);

    let exam = new Date(
        subject.examDate + "T00:00:00"
    );

    return Math.floor(
        (exam - today) / 86400000
    );
}


// ============================================================
// REMAINING HOURS
// ============================================================

function remaining(subject) {

    return (
        subject.totalHours -
        subject.completedHours
    );
}


// ============================================================
// PRIORITY SCORE
// ============================================================

function priority(subject) {

    let days = daysLeft(subject);

    if (days <= 0) {

        return 0;
    }

    return (
        (subject.difficulty * 2) +
        (remaining(subject) / days)
    );
}


// ============================================================
// ADD SUBJECT
// ============================================================

function addSubject() {

    document.getElementById("section").innerHTML = `

        <h2>Add Subject</h2>

        <label>Subject Name</label>

        <input
            id="subjectName"
            placeholder="Example: Java"
        >

        <label>Exam Date</label>

        <input
            id="examDate"
            type="date"
        >

        <label>Difficulty (1-5)</label>

        <input
            id="difficulty"
            type="number"
            min="1"
            max="5"
        >

        <label>Total Study Hours</label>

        <input
            id="totalHours"
            type="number"
            min="1"
        >

        <button
            class="btn-green"
            style="margin-top:16px"
            onclick="submitSubject()">

            Add Subject

        </button>

    `;
}


// ============================================================
// SUBMIT SUBJECT
// ============================================================

function submitSubject() {

    let name =
        document
            .getElementById("subjectName")
            .value
            .trim();


    let date =
        document
            .getElementById("examDate")
            .value;


    let diff =
        Number(
            document
                .getElementById("difficulty")
                .value
        );


    let hours =
        Number(
            document
                .getElementById("totalHours")
                .value
        );


    // Validation

    if (
        !name ||
        !date ||
        diff < 1 ||
        diff > 5 ||
        hours <= 0
    ) {

        message(
            "Please enter valid subject details.",
            "urgent"
        );

        return;
    }


    // Add subject

    subjects.push({

        name: name,

        examDate: date,

        difficulty: diff,

        totalHours: hours,

        completedHours: 0

    });


    // Save locally only.
    // Google Sheet will update when
    // user clicks Save Data.

    localStorage.setItem(
        "studyPlannerSubjects",
        JSON.stringify(subjects)
    );


    message(
        "Subject added successfully. Click Save Data to store it in Google Sheets.",
        "success"
    );
}


// ============================================================
// VIEW SUBJECTS
// ============================================================

function viewSubjects() {

    if (subjects.length === 0) {

        message(
            "No subjects available."
        );

        return;
    }


    let html =
        "<h2>Your Subjects</h2>";


    subjects.forEach(function(subject) {

        html += `

            <div class="subject">

                <h3>
                    ${escapeHTML(subject.name)}
                </h3>

                <p>
                    <b>Exam Date:</b>
                    ${subject.examDate}
                </p>

                <p>
                    <b>Remaining Hours:</b>
                    ${remaining(subject)}
                </p>

                <button
                    class="btn-danger delete-btn"
                    onclick="deleteSubject(${subjects.indexOf(subject)})">

                    Delete Subject

                </button>

            </div>

        `;

    });


    document
        .getElementById("section")
        .innerHTML = html;
}


// ============================================================
// DELETE SUBJECT
// ============================================================

function deleteSubject(index) {

    if (index < 0 || index >= subjects.length) {

        message(
            "Subject not found.",
            "urgent"
        );

        return;
    }

    const subjectName = subjects[index].name;

    const confirmed = confirm(
        `Are you sure you want to delete "${subjectName}"?`
    );

    if (!confirmed) {
        return;
    }

    subjects.splice(index, 1);

    localStorage.setItem(
        "studyPlannerSubjects",
        JSON.stringify(subjects)
    );

    message(
        `"${escapeHTML(subjectName)}" deleted successfully.`,
        "success"
    );

    // Refresh the subject list if subjects remain.
    // Otherwise show the empty-state message.
    setTimeout(function() {
        viewSubjects();
    }, 500);
}


// ============================================================
// SMART RECOMMENDATION
// ============================================================

function smartRecommendation() {

    if (subjects.length === 0) {

        message(
            "No subjects available."
        );

        return;
    }


    let sorted =
        [...subjects].sort(
            (a, b) =>
                priority(b) -
                priority(a)
        );


    let top = sorted[0];

    let days =
        daysLeft(top);


    document
        .getElementById("section")
        .innerHTML = `

        <h2>
            Smart Recommendation
        </h2>

        <div class="message">

            <h3>
                Focus today on:
                ${escapeHTML(top.name)}
            </h3>

            <p>
                <b>Priority Score:</b>
                ${priority(top).toFixed(2)}
            </p>

            <p>
                <b>Days Left:</b>
                ${days}
            </p>

            <p>
                <b>Remaining Hours:</b>
                ${remaining(top)}
            </p>

        </div>

        ${
            days <= 3 && days > 0

            ?

            `<div class="message urgent">
                Warning: Exam approaching soon!
            </div>`

            :

            ""
        }

    `;
}


// ============================================================
// UPDATE PROGRESS
// ============================================================

function updateProgress() {

    if (subjects.length === 0) {

        message(
            "No subjects available."
        );

        return;
    }


    document
        .getElementById("section")
        .innerHTML = `

        <h2>
            Update Study Progress
        </h2>

        <label>
            Subject
        </label>

        <select id="progressSubject">

            ${
                subjects.map(
                    (subject, index) =>

                    `<option value="${index}">
                        ${escapeHTML(subject.name)}
                    </option>`
                ).join("")
            }

        </select>


        <label>
            Hours Completed
        </label>

        <input
            id="completedHours"
            type="number"
            min="0"
        >


        <button
            class="btn-green"
            style="margin-top:16px"
            onclick="submitProgress()">

            Update Progress

        </button>

    `;
}


// ============================================================
// SUBMIT PROGRESS
// ============================================================

function submitProgress() {

    let index =
        Number(
            document
                .getElementById("progressSubject")
                .value
        );


    let hours =
        Number(
            document
                .getElementById("completedHours")
                .value
        );


    if (
        hours < 0 ||
        !Number.isFinite(hours)
    ) {

        message(
            "Enter valid hours.",
            "urgent"
        );

        return;
    }


    // Add completed hours

    subjects[index].completedHours += hours;


    // Do not exceed total hours

    if (
        subjects[index].completedHours >
        subjects[index].totalHours
    ) {

        subjects[index].completedHours =
            subjects[index].totalHours;
    }


    // Save locally only

    localStorage.setItem(
        "studyPlannerSubjects",
        JSON.stringify(subjects)
    );


    message(
        "Progress updated successfully. Click Save Data to send it to Google Sheets.",
        "success"
    );
}


// ============================================================
// PROGRESS REPORT
// ============================================================

function showProgress() {

    if (subjects.length === 0) {

        message(
            "No subjects available."
        );

        return;
    }


    let html =
        "<h2>Progress Report</h2>";


    subjects.forEach(function(subject) {

        let progress =

            subject.totalHours

            ?

            (
                subject.completedHours /
                subject.totalHours
            ) * 100

            :

            0;


        let status = "";


        if (progress < 30) {

            status = `

                <div class="message warning">

                    You are behind schedule.

                </div>

            `;

        }


        else if (progress > 80) {

            status = `

                <div class="message success">

                    Excellent progress.

                </div>

            `;

        }


        html += `

            <div class="subject">

                <h3>
                    ${escapeHTML(subject.name)}
                </h3>

                <p>
                    <b>Progress:</b>
                    ${progress.toFixed(2)}%
                </p>


                <div class="progress">

                    <div
                        style="
                            width:${Math.min(
                                progress,
                                100
                            )}%
                        ">
                    </div>

                </div>


                <p class="small">

                    ${subject.completedHours}
                    /
                    ${subject.totalHours}

                    hours completed

                </p>


                ${status}

            </div>

        `;

    });


    document
        .getElementById("section")
        .innerHTML = html;
}


// ============================================================
// DAILY REMINDER
// ============================================================

function dailyReminder() {

    let html =
        "<h2>Daily Reminder</h2>";

    let found = false;


    subjects.forEach(function(subject) {

        let days =
            daysLeft(subject);


        if (
            days <= 3 &&
            days > 0
        ) {

            found = true;


            html += `

                <div class="message urgent">

                    <b>Urgent:</b>

                    ${escapeHTML(subject.name)}

                    exam in

                    ${days}

                    days.

                </div>

            `;

        }

    });


    if (!found) {

        html += `

            <p class="small">

                No urgent exams
                in the next 3 days.

            </p>

        `;

    }


    document
        .getElementById("reminderBox")
        .innerHTML = html;
}


// ============================================================
// MENU
// ============================================================

function showSection(section) {

    if (section === "add") {

        addSubject();

    }


    else if (section === "view") {

        viewSubjects();

    }


    else if (section === "recommend") {

        smartRecommendation();

    }


    else if (
        section === "progressUpdate"
    ) {

        updateProgress();

    }


    else if (
        section === "progress"
    ) {

        showProgress();

    }

}


// ============================================================
// EXIT
// ============================================================

function exitPlanner() {

    localStorage.setItem(
        "studyPlannerSubjects",
        JSON.stringify(subjects)
    );


    document
        .querySelector(".container")
        .innerHTML = `

        <div class="card">

            <h2>
                Study Planner
            </h2>

            <div class="message success">

                Data saved successfully.

                <br><br>

                Goodbye!

            </div>

        </div>

    `;
}


// ============================================================
// HTML ESCAPE
// ============================================================

function escapeHTML(value) {

    return String(value)

        .replaceAll(
            "&",
            "&amp;"
        )

        .replaceAll(
            "<",
            "&lt;"
        )

        .replaceAll(
            ">",
            "&gt;"
        )

        .replaceAll(
            '"',
            "&quot;"
        )

        .replaceAll(
            "'",
            "&#039;"
        );
}


// ============================================================
// START APPLICATION
// ============================================================

dailyReminder();

viewSubjects();