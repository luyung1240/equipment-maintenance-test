const STAFF_NOTIFICATION_EMAIL = "luyung1240@gmail.com";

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

    // 動作 1：新增報修單（含 N 欄現場照片 Base64 字串）+ 自動發送 Email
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
          "", // L欄：報修原因
          "", // M欄：處理(修繕)方式
          data.photoData || "" // N欄：現場故障照片 (壓縮後 DataURL)
        ]);

        sendRepairEmailNotification(data);
      }
      return ContentService
        .createTextOutput(JSON.stringify({ status: "success" }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // 動作 2：勾選完成修繕並更新 Repairs 分頁紀錄（對應 K, L, M 欄）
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

function sendRepairEmailNotification(data) {
  if (!STAFF_NOTIFICATION_EMAIL) return;
  const urgencyTag = data.urgency === "緊急" ? "【🚨 緊急報修】" : "【一般報修】";
  const hasPhotoText = data.photoData ? "是（請至管理儀表板檢視現場照片）" : "無附圖";
  const subject = `${urgencyTag} 校園大樓設備報修通知 - ${data.equipmentName} (${data.ticketId})`;
  
  const body = `您好，校園大樓設備維護系統收到一筆新的報修工單：\n\n` +
               `• 工單編號：${data.ticketId}\n` +
               `• 緊急程度：${data.urgency}\n` +
               `• 報修設備：${data.equipmentName} (${data.equipmentId})\n` +
               `• 所在位置：${data.floor} - ${data.location}\n` +
               `• 異常狀況：${data.issue}\n` +
               `• 現場照片：${hasPhotoText}\n` +
               `• 報修人：${data.reporterName} (${data.reporterEmail || "未提供信箱"})\n` +
               `• 通報時間：${data.timestamp}\n\n` +
               `請前往維護管理儀表板檢視並進行派工：\n` +
               `https://luyung1240.github.io/equipment-maintenance-test/`;

  MailApp.sendEmail(STAFF_NOTIFICATION_EMAIL, subject, body);
}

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
