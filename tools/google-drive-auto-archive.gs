/**
 * 「四季星辰 · 生辰与心愿档案库」Google Drive 按人自动分类归档网关 (Google Apps Script)
 * 安全增强版：内置 LockService 并发锁、表格公式注入转义、50,000 字单元格保护与无限长度云盘 Markdown 优先落盘。
 */

const CONFIG = {
  ROOT_FOLDER_ID: 'PASTE_YOUR_DRIVE_ROOT_FOLDER_ID',
  PEOPLE_FOLDER_ID: 'PASTE_YOUR_DRIVE_PEOPLE_FOLDER_ID',
  SPREADSHEET_ID: 'PASTE_YOUR_GOOGLE_SHEET_ID',
  OVERVIEW_TAB: '📋 全部收礼人总览'
};

function safeCell(val, maxLen) {
  let s = String(val === undefined || val === null ? '' : val);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  if (maxLen && s.length > maxLen) {
    s = s.slice(0, maxLen) + '\n...[超长回信全文已完整保存在 Google Drive 个人专属档案]';
  }
  return s;
}

function safeTabName(raw) {
  const cleaned = String(raw || '访客').replace(/[:\\/?*\[\]]/g, ' ').trim() || '访客';
  return ('💖 ' + cleaned).slice(0, 28);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const cleanName = String(data.name || '神秘访客').trim().slice(0, 60) || '神秘访客';
    const category = String(data.category || '星辰访客').trim().slice(0, 40) || '星辰访客';
    const avatar = String(data.avatar || '🦌').slice(0, 8);
    const month = Math.min(12, Math.max(1, parseInt(data.month, 10) || 12));
    const day = Math.min(31, Math.max(1, parseInt(data.day, 10) || 25));
    const bdayLabel = month + '月' + day + '日';
    const nowStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
    const fullMsg = String(data.messageToYou || '');

    // 1. 优先写入 Google Drive 个人专属分类文件夹（支持无限长度回信 + 雪地亲笔签名 PNG，不受表格 50000 字限制）
    const peopleRoot = DriveApp.getFolderById(CONFIG.PEOPLE_FOLDER_ID);
    const folderTitle = (category + ' · ' + avatar + ' ' + cleanName).replace(/[\\/:*?"<>|]/g, '_');
    const existingFolders = peopleRoot.getFoldersByName(folderTitle);
    const personFolder = existingFolders.hasNext() ? existingFolders.next() : peopleRoot.createFolder(folderTitle);

    const mdName = '💌 ' + cleanName + '的生辰心愿与回信全记录.md';
    const entryBlock = [
      '\n## [' + nowStr + '] 圣诞初雪篇 (' + String(data.eventType || '记录') + ')',
      '- **头像与昵称**：' + avatar + ' ' + cleanName + '（分类：' + category + '）',
      '- **生辰与星座**：' + bdayLabel + ' · ' + String(data.zodiacName || ''),
      data.drawnPrize ? '- **已拆预定盲盒礼物**：' + String(data.drawnPrize) : '',
      data.wish ? '- **许下的星辰心愿**：' + String(data.wish) : '',
      fullMsg ? '\n### 她写给我的话（完整无删减原文）：\n' + fullMsg + '\n' : ''
    ].filter(Boolean).join('\n');

    const mdFiles = personFolder.getFilesByName(mdName);
    if (mdFiles.hasNext()) {
      const f = mdFiles.next();
      f.setContent(f.getBlob().getDataAsString('UTF-8') + '\n' + entryBlock);
    } else {
      personFolder.createFile(mdName, '# ' + avatar + ' ' + cleanName + ' · 跨节日专属惊喜档案\n' + entryBlock, MimeType.PLAIN_TEXT);
    }

    if (data.snowSignatureDataUrl && data.snowSignatureDataUrl.length < 2500000 && data.snowSignatureDataUrl.indexOf('data:image/png;base64,') === 0) {
      const bytes = Utilities.base64Decode(data.snowSignatureDataUrl.split('base64,')[1]);
      if (bytes.length > 8 && (bytes[0] & 0xff) === 0x89 && bytes[1] === 0x50) {
        const blob = Utilities.newBlob(bytes, 'image/png', '❄️ 圣诞雪地亲笔签名_' + nowStr.replace(/[: ]/g, '-') + '.png');
        personFolder.createFile(blob);
      }
    }

    // 2. 更新「全部收礼人总览」与个人专属表格分页（带公式注入转义与 45000 字预览裁剪）
    const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    const overview = ss.getSheetByName(CONFIG.OVERVIEW_TAB) || ss.getSheets()[0];
    const countdownFormula = '=LET(b, DATE(YEAR(TODAY()), ' + month + ', MIN(' + day + ', DAY(EOMONTH(DATE(YEAR(TODAY()), ' + month + ', 1), 0)))), IF(b < TODAY(), DATE(YEAR(TODAY())+1, ' + month + ', MIN(' + day + ', DAY(EOMONTH(DATE(YEAR(TODAY())+1, ' + month + ', 1), 0)))) - TODAY(), b - TODAY()))';

    const values = overview.getDataRange().getDisplayValues();
    let targetRow = -1;
    for (let r = 1; r < values.length; r++) {
      if (String(values[r][1]).trim() === cleanName && String(values[r][3]).trim() === bdayLabel) {
        targetRow = r + 1;
        break;
      }
    }

    if (targetRow === -1) {
      targetRow = overview.getLastRow() + 1;
      overview.getRange(targetRow, 1, 1, 11).setValues([[
        safeCell(avatar, 20), safeCell(cleanName, 100), safeCell(category, 100), safeCell(bdayLabel, 40),
        safeCell(data.year || '', 20), safeCell(data.zodiacName || '', 40), countdownFormula,
        safeCell(data.drawnPrize || '', 500), safeCell(data.wish || '', 2000), safeCell(fullMsg, 45000), nowStr
      ]]);
    } else {
      if (data.drawnPrize) overview.getRange(targetRow, 8).setValue(safeCell(data.drawnPrize, 500));
      if (data.wish) overview.getRange(targetRow, 9).setValue(safeCell(data.wish, 2000));
      if (fullMsg) {
        const prev = String(overview.getRange(targetRow, 10).getDisplayValue() || '');
        overview.getRange(targetRow, 10).setValue(safeCell(prev ? (prev + '\n---\n' + fullMsg) : fullMsg, 45000));
      }
      overview.getRange(targetRow, 11).setValue(nowStr);
    }

    const tabName = safeTabName(cleanName);
    let personTab = ss.getSheetByName(tabName);
    if (!personTab) {
      personTab = ss.insertSheet(tabName);
      personTab.appendRow(['时间', '节日章节', '圣诞头像', '专属分类', '生日', '已拆预定盲盒', '许下的心愿', '写给我的话']);
      personTab.setFrozenRows(1);
    }
    personTab.appendRow([
      nowStr, '2026 圣诞初雪篇', safeCell(avatar, 20), safeCell(category, 100), safeCell(bdayLabel, 40),
      safeCell(data.drawnPrize || '-', 500), safeCell(data.wish || '-', 2000), safeCell(fullMsg || '(进入守护树打卡)', 45000)
    ]);

    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  } catch (_) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
