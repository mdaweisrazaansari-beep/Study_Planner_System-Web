function doGet() {
  return ContentService
    .createTextOutput("Study Planner API is working!");
}

function doPost(e) {
  try {
    const sheet = SpreadsheetApp
      .getActiveSpreadsheet()
      .getSheetByName("Subjects");

    if (!sheet) {
      throw new Error("Sheet named 'Subjects' was not found.");
    }

    if (!e || !e.postData || !e.postData.contents) {
      throw new Error("No data received.");
    }

    const data = JSON.parse(e.postData.contents);
    const subjects = Array.isArray(data.subjects) ? data.subjects : [];

    // Make sure the header exists.
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        "Date & Time", "Subject", "Exam Date", "Difficulty",
        "Total Hours", "Completed Hours", "Remaining Hours",
        "Days Left", "Priority Score"
      ]);
    }

    // Read existing rows (row 1 is the header).
    const lastRow = sheet.getLastRow();
    const existing = lastRow > 1
      ? sheet.getRange(2, 1, lastRow - 1, 9).getValues()
      : [];

    // Use Subject + Exam Date as the unique key.
    // This lets progress updates modify the same row.
    const key = (name, examDate) =>
      String(name).trim().toLowerCase() + "|" + normalizeDate(examDate);

    const incomingKeys = new Set();

    subjects.forEach(subject => {
      incomingKeys.add(key(subject.name, subject.examDate));
    });

    // Existing rows indexed by the same key.
    const rowMap = new Map();

    existing.forEach((row, index) => {
      const rowNumber = index + 2;
      const rowKey = key(row[1], row[2]);

      if (rowKey) {
        rowMap.set(rowKey, rowNumber);
      }
    });

    // Update existing rows or append new rows.
    subjects.forEach(subject => {

      const examDate = subject.examDate;
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const exam = new Date(examDate + "T00:00:00");
      const daysLeft = Math.floor((exam - today) / 86400000);

      const totalHours = Number(subject.totalHours) || 0;
      const completedHours = Number(subject.completedHours) || 0;
      const difficulty = Number(subject.difficulty) || 0;
      const remainingHours = totalHours - completedHours;

      let priorityScore = 0;
      if (daysLeft > 0) {
        priorityScore =
          (difficulty * 2) +
          (remainingHours / daysLeft);
      }

      const values = [
        new Date(),
        subject.name,
        subject.examDate,
        difficulty,
        totalHours,
        completedHours,
        remainingHours,
        daysLeft,
        Number(priorityScore.toFixed(2))
      ];

      const rowNumber = rowMap.get(key(subject.name, subject.examDate));

      if (rowNumber) {
        // UPDATE THE SAME ROW. No duplicate row is created.
        sheet.getRange(rowNumber, 1, 1, 9).setValues([values]);
      } else {
        // New subject: create one new row.
        sheet.appendRow(values);
      }
    });

    // Delete rows that no longer exist in the browser's subject list.
    // This also keeps Google Sheets synchronized after Delete Subject.
    for (let row = sheet.getLastRow(); row >= 2; row--) {
      const subjectName = sheet.getRange(row, 2).getValue();
      const examDate = sheet.getRange(row, 3).getValue();
      const rowKey = key(subjectName, examDate);

      if (!incomingKeys.has(rowKey)) {
        sheet.deleteRow(row);
      }
    }

    return jsonResponse({
      success: true,
      message: "Google Sheet synchronized successfully."
    });

  } catch (error) {
    return jsonResponse({
      success: false,
      message: error.message
    });
  }
}

function normalizeDate(value) {
  if (value instanceof Date && !isNaN(value.getTime())) {
    return Utilities.formatDate(
      value,
      Session.getScriptTimeZone(),
      "yyyy-MM-dd"
    );
  }

  const text = String(value || "").trim();
  const parsed = new Date(text);

  if (!isNaN(parsed.getTime())) {
    return Utilities.formatDate(
      parsed,
      Session.getScriptTimeZone(),
      "yyyy-MM-dd"
    );
  }

  return text;
}

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
