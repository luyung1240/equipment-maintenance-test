// ★ 請在這裡填入要接收報修通知的維修人員 Email（Demo 時建議填你自己的信箱方便現場展示）
const STAFF_NOTIFICATION_EMAIL = "luyung1240@gmail.com";

// 1. 讀取雙分頁最新 JSON 資料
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

// 2. 寫入新報修單（並自動寄信）與更新完工狀態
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

    // 動作 1：新增一筆報修單至 Repairs 分頁 + 自動發送 Email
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
          ""  // M欄：處理(修繕)方式
        ]);

        // ★ 自動發送 Email 通知維修人員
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

// 寄信輔助函式
function sendRepairEmailNotification(data) {
  if (!STAFF_NOTIFICATION_EMAIL) return;
  const urgencyTag = data.urgency === "緊急" ? "【🚨 緊急報修】" : "【一般報修】";
  const subject = `${urgencyTag} 校園大樓設備報修通知 - ${data.equipmentName} (${data.ticketId})`;
  
  const body = `您好，校園大樓設備維護系統收到一筆新的報修工單：\n\n` +
               `• 工單編號：${data.ticketId}\n` +
               `• 緊急程度：${data.urgency}\n` +
               `• 報修設備：${data.equipmentName} (${data.equipmentId})\n` +
               `• 所在位置：${data.floor} - ${data.location}\n` +
               `• 異常狀況：${data.issue}\n` +
               `• 報修人：${data.reporterName} (${data.reporterEmail || "未提供信箱"})\n` +
               `• 通報時間：${data.timestamp}\n\n` +
               `請前往維護管理儀表板檢視並進行派工：\n` +
               `https://luyung1240.github.io/equipment-maintenance-test/`;

  MailApp.sendEmail(STAFF_NOTIFICATION_EMAIL, subject, body);
}

// 將工作表轉成 JSON 陣列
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
function testSendEmail() {
  sendRepairEmailNotification({
    ticketId: "TEST-001",
    urgency: "緊急",
    equipmentName: "箱型冷氣機",
    equipmentId: "ENG-03F-AHU02",
    floor: "3F",
    location: "302 電腦教室",
    issue: "系統自動寄信功能測試",
    reporterName: "測試人員",
    reporterEmail: "luyung1240@gmail.com",
    timestamp: "2026-12-15 15:10"
  });
}
