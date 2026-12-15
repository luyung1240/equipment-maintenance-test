// 1. 讓網頁開啟或重整時，一次透過 HTTP GET 同時抓回「Equipments」與「Repairs」兩個分頁的最新 JSON 資料（零快取延遲！）
function doGet(e) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const equipSheet = ss.getSheetByName("Equipments") || ss.getSheets()[0];
  const repairSheet = ss.getSheetByName("Repairs") || ss.getSheets()[1];

  return ContentService
    .createTextOutput(JSON.stringify({
      status: "success",
      equipments: sheetToJson(equipSheet),
      repairs: sheetToJson(repairSheet)
    }))
    .setMimeType(ContentService.MimeType.JSON);
}

// 2. 接收網頁「我要報修」與「勾選完成修繕」的寫入請求，精準寫入「Repairs」分頁
function doPost(e) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const repairSheet = ss.getSheetByName("Repairs") || ss.getSheets()[1];

    let rawBody = "{}";
    if (e.parameter && e.parameter.payload) {
      rawBody = e.parameter.payload;
    } else if (e.postData && e.postData.contents) {
      rawBody = e.postData.contents;
    }
    const data = JSON.parse(rawBody);

    // 動作 1：新增一筆報修單至 Repairs 分頁
    if (data.action === "addRepair") {
      const existingRows = repairSheet.getDataRange().getValues();
      const isDuplicate = existingRows.some(row => String(row[0]).trim() === String(data.ticketId).trim());
      if (!isDuplicate) {
        repairSheet.appendRow([
          data.ticketId || "",
          data.timestamp || "",
          data.reporterName || "",
          data.equipmentName || "",
          data.equipmentId || "",
          data.floor || "",
          data.location || "",
          data.reporterEmail || "",
          data.urgency || "不緊急",
          data.issue || "",
          false,
          "",
          "",
          ""
        ]);
      }
      return ContentService
        .createTextOutput(JSON.stringify({ status: "success" }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // 動作 2：勾選完成修繕並更新 Repairs 分頁紀錄
    if (data.action === "updateRepair") {
      const rows = repairSheet.getDataRange().getValues();
      for (let i = 1; i < rows.length; i++) {
        if (String(rows[i][0]).trim() === String(data.ticketId).trim()) {
          const rowIndex = i + 1;
          repairSheet.getRange(rowIndex, 11).setValue(Boolean(data.completed));
        if (data.repairCause !== undefined) repairSheet.getRange(rowIndex, 12).setValue(data.repairCause);
        if (data.repairAction !== undefined) repairSheet.getRange(rowIndex, 13).setValue(data.repairAction);
          break;
        }
      }
      return ContentService
        .createTextOutput(JSON.stringify({ status: "success" }))
        .setMimeType(ContentService.MimeType.JSON);
    }
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: "error", message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// 輔助工具：將任意工作表轉成 JSON 陣列
function sheetToJson(sheet) {
  if (!sheet) return [];
  const rows = sheet.getDataRange().getValues();
  if (rows.length < 2) return [];
  const headers = rows[0].map(h => String(h).trim());
  const list = [];
  for (let i = 1; i < rows.length; i++) {
    let obj = {};
    for (let j = 0; j < headers.length; j++) {
      obj[headers[j]] = rows[i][j];
    }
    list.push(obj);
  }
  return list;
}
