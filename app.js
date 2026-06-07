let MUSIC_MASTER = []; // 読み込んだ楽曲リスト
let CHECKED_SONGS = {}; // チェック状態（背景色変更状態）を保持するオブジェクト

// 英字IやVとローマ数字ⅠやⅤを同一視するための文字列正規化関数
function normalizeString(str) {
  if (!str) return "";
  return str.toLowerCase()
    .replace(/[i１]/g, 'i')
    .replace(/[v５]/g, 'v')
    .replace(/[x０]/g, 'x')
    .replace(/Ⅰ/g, 'i')
    .replace(/Ⅱ/g, 'ii')
    .replace(/Ⅲ/g, 'iii')
    .replace(/Ⅳ/g, 'iv')
    .replace(/Ⅴ/g, 'v')
    .replace(/Ⅵ/g, 'vi')
    .replace(/Ⅶ/g, 'vii')
    .replace(/Ⅷ/g, 'viii')
    .replace(/Ⅸ/g, 'ix')
    .replace(/Ⅹ/g, 'x');
}

// 1. ローカルストレージ操作（チェック状態保存用）
function loadCheckedState() {
  const data = localStorage.getItem('sdvx_lv18_checked');
  CHECKED_SONGS = data ? JSON.parse(data) : {};
}

function saveCheckedState() {
  localStorage.setItem('sdvx_lv18_checked', JSON.stringify(CHECKED_SONGS));
}

// 2. クォーテーションや改行に対応した高度なCSVパース関数
function parseCSV(text) {
  let lines = [];
  let row = [''];
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    let c = text[i];
    let next = text[i+1];

    if (c === '"') {
      if (inQuotes && next === '"') {
        row[row.length - 1] += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === ',' && !inQuotes) {
      row.push('');
    } else if ((c === '\r' || c === '\n') && !inQuotes) {
      if (c === '\r' && next === '\n') { i++; }
      lines.push(row);
      row = [''];
    } else {
      row[row.length - 1] += c;
    }
  }
  if (row.length > 1 || row[0] !== '') {
    lines.push(row);
  }
  return lines;
}

// 各レベルヘッダーおよび全体フッターの「チェック数/総数」表示を一斉更新する関数
function updateProgressCounts() {
  let totalSongsCount = MUSIC_MASTER.length;
  let totalCheckedCount = 0;

  const levelCounts = {};
  for (let l = 0; l <= 9; l++) {
    const lvlKey = (18.0 + l / 10).toFixed(1);
    levelCounts[lvlKey] = { total: 0, checked: 0 };
  }

  MUSIC_MASTER.forEach(music => {
    const lvlKey = music.level.toFixed(1);
    if (levelCounts[lvlKey]) {
      levelCounts[lvlKey].total++;
      if (CHECKED_SONGS[music.id]) {
        levelCounts[lvlKey].checked++;
        totalCheckedCount++;
      }
    }
  });

  for (const lvlKey in levelCounts) {
    const badge = document.getElementById(`progress-badge-${lvlKey.replace('.', '_')}`);
    if (badge) {
      badge.textContent = `${levelCounts[lvlKey].checked} / ${levelCounts[lvlKey].total}`;
    }
  }

  const totalDisplay = document.getElementById('total-progress-display');
  if (totalDisplay) {
    totalDisplay.textContent = `${totalCheckedCount} / ${totalSongsCount}`;
  }
}

// 3. レベル（18.0〜18.9）ごとに仕分けて画面に一斉描画する関数（動的ソート対応版）
function renderList() {
  const container = document.getElementById('list-container');
  const sortCheckbox = document.getElementById('sort-checkbox');
  if (!container) return;
  container.innerHTML = '';

  // ソート用チェックボックスの状態を取得
  const shouldSortByMark = sortCheckbox ? sortCheckbox.checked : false;

  const groups = {};
  for (let l = 0; l <= 9; l++) {
    const lvlKey = (18.0 + l / 10).toFixed(1);
    groups[lvlKey] = [];
  }

  MUSIC_MASTER.forEach(music => {
    const lvlKey = music.level.toFixed(1);
    if (groups[lvlKey]) {
      groups[lvlKey].push(music);
    }
  });

  for (const lvlKey in groups) {
    const songs = groups[lvlKey];
    if (songs.length === 0) continue;

    // 【新規改善】チェックボックスの状態に応じて並び順を分岐
    if (shouldSortByMark) {
      // ONの時：未マーク(false)が上、マーク済(true)が下。同じ状態同士なら曲名順
      songs.sort((a, b) => {
        const aChecked = !!CHECKED_SONGS[a.id];
        const bChecked = !!CHECKED_SONGS[b.id];
        if (aChecked !== bChecked) {
          return aChecked ? 1 : -1; // false(-1)を優先して上にする
        }
        return a.title.localeCompare(b.title, 'ja'); // 同じなら五十音順
      });
    } else {
      // OFFの時：従来通りの純粋な曲名順
      songs.sort((a, b) => a.title.localeCompare(b.title, 'ja'));
    }

    const section = document.createElement('section');
    const classLvl = lvlKey.replace('.', '_');
    section.className = `level-section lv-${classLvl}`;

    const titleContainer = document.createElement('div');
    titleContainer.className = 'level-title-container';

    const title = document.createElement('h2');
    title.className = 'level-title';
    title.textContent = `LEVEL ${lvlKey}`;

    const progressBadge = document.createElement('span');
    progressBadge.className = 'level-progress';
    progressBadge.id = `progress-badge-${classLvl}`;
    progressBadge.textContent = `0 / ${songs.length}`;

    titleContainer.appendChild(title);
    titleContainer.appendChild(progressBadge);
    section.appendChild(titleContainer);

    const grid = document.createElement('div');
    grid.className = 'music-grid';

    songs.forEach(music => {
      const card = document.createElement('div');
      card.className = 'music-card';
      card.id = `card-${music.id}`;
      card.textContent = music.title;

      if (CHECKED_SONGS[music.id]) {
        card.classList.add('checked');
      }

      card.addEventListener('click', () => {
        if (card.classList.contains('checked')) {
          card.classList.remove('checked');
          delete CHECKED_SONGS[music.id];
        } else {
          card.classList.add('checked');
          CHECKED_SONGS[music.id] = true;
        }
        saveCheckedState();
        updateProgressCounts();
        
        // 【重要】マークソートがONの時は、クリックした瞬間にも位置が入れ替わるようにリストを再配置
        if (shouldSortByMark) {
          renderList();
        }
      });

      grid.appendChild(card);
    });

    section.appendChild(grid);
    container.appendChild(section);
  }

  updateProgressCounts();
}

// 4. 検索文字に合わせてジャンプ用ドロップダウンの選択肢を絞り込む関数
function updateJumpSelectOptions() {
  const jumpSelect = document.getElementById('jump-select');
  const searchInput = document.getElementById('search-input');
  if (!jumpSelect) return;

  jumpSelect.innerHTML = '';

  const defaultOpt = document.createElement('option');
  defaultOpt.value = "";
  defaultOpt.textContent = MUSIC_MASTER.length > 0 ? "-- 楽曲を選択してジャンプ --" : "-- マスタ未読込 --";
  jumpSelect.appendChild(defaultOpt);

  if (!MUSIC_MASTER || MUSIC_MASTER.length === 0) return;

  const rawKeyword = searchInput ? searchInput.value.trim() : "";
  const keyword = normalizeString(rawKeyword);

  const filteredSongs = MUSIC_MASTER.filter(music => {
    const normalizedTitle = normalizeString(music.title);
    if (keyword === "i" || keyword === "v") {
      return (normalizedTitle === keyword || normalizedTitle === `${keyword}[exh]`);
    } else {
      return normalizedTitle.includes(keyword);
    }
  });

  filteredSongs.sort((a, b) => a.level - b.level || a.title.localeCompare(b.title, 'ja'));

  filteredSongs.forEach(music => {
    const option = document.createElement('option');
    option.value = music.id;
    option.textContent = `[${music.level.toFixed(1)}] ${music.title}`;
    jumpSelect.appendChild(option);
  });
}

// 5. 選ばれた楽曲カードまでスクロールし、ハイライトする処理
function jumpToMusicCard(musicId) {
  if (!musicId) return;

  const targetCard = document.getElementById(`card-${musicId}`);
  if (targetCard) {
    targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    targetCard.classList.remove('jump-highlight');
    setTimeout(() => {
      targetCard.classList.add('jump-highlight');
    }, 100);
  }
}

// 6. 同一ディレクトリから music_master_level_18.csv を自動取得
function loadMasterCSVFromDirectory() {
  const basePath = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/') + 1);
  const targetUrl = window.location.origin + basePath + 'music_master_level_18.csv';

  fetch(targetUrl)
    .then(response => {
      if (!response.ok) {
        throw new Error('music_master_level_18.csv が見つかりませんでした。リポジトリに正しく配置されているか確認してください。');
      }
      return response.text();
    })
    .then(text => {
      const rows = parseCSV(text);
      const parsedMaster = [];

      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        if (!row || row.length < 3) continue;

        const id = row[0];
        const title = row[1];
        const level = row[2];

        if (id && title && level) {
          parsedMaster.push({
            id: id.trim(),
            title: title.trim(),
            level: parseFloat(level) || 18.0
          });
        }
      }

      if (parsedMaster.length > 0) {
        MUSIC_MASTER = parsedMaster;
        
        renderList();
        updateJumpSelectOptions();
        
        const statusEl = document.getElementById('master-status');
        if (statusEl) {
          statusEl.textContent = `楽曲マスタ自動同期完了 (${MUSIC_MASTER.length}曲)`;
          statusEl.style.color = "#68d391";
        }
      }
    })
    .catch(error => {
      const statusEl = document.getElementById('master-status');
      if (statusEl) {
        statusEl.textContent = error.message;
        statusEl.style.color = "#e53e3e";
      }
    });
}

// 7. CSVエクスポート機能
function exportToCSV() {
  let csvContent = "musicId,checked\n";
  for (const musicId in CHECKED_SONGS) {
    if (CHECKED_SONGS[musicId]) {
      csvContent += `${musicId},1\n`;
    }
  }
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", "sdvx_lv18_checklist_backup.csv");
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// 8. CSVインポート機能
function handleCSVImport(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    const text = e.target.result;
    const rows = parseCSV(text);
    const newChecked = {};

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      if (!row || row.length < 2) continue;
      
      const musicId = row[0].trim();
      const checkedValue = row[1].trim();

      if (musicId && checkedValue === "1") {
        newChecked[musicId] = true;
      }
    }

    CHECKED_SONGS = newChecked;
    saveCheckedState();
    renderList();
    event.target.value = '';
    alert("チェック状況のインポートが完了しました！");
  };
  reader.readAsText(file);
}

// 9. 初期イベント紐付け
window.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('search-input');
  const jumpSelect = document.getElementById('jump-select');
  const exportBtn = document.getElementById('export-btn');
  const importInput = document.getElementById('import-input');
  const sortCheckbox = document.getElementById('sort-checkbox'); // 【新規取得】

  loadCheckedState();
  loadMasterCSVFromDirectory();

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      updateJumpSelectOptions();
    });
  }

  if (jumpSelect) {
    jumpSelect.addEventListener('change', (e) => {
      const musicId = e.target.value;
      jumpToMusicCard(musicId);
    });
  }

  // 【新規追加】フッターのチェックボックスが切り替わったら、即座に画面ソートを再反映するイベント
  if (sortCheckbox) {
    sortCheckbox.addEventListener('change', () => {
      renderList();
    });
  }

  if (exportBtn) exportBtn.addEventListener('click', exportToCSV);
  if (importInput) importInput.addEventListener('change', handleCSVImport);
});