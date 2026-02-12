/**
 * 顧客向け表示画面のスクリプト
 */

$(document).ready(function() {
  const REFRESH_INTERVAL = 15000; // 15秒ごとに更新
  
  // 初回読み込み
  fetchData();
  
  // 定期的に更新
  setInterval(fetchData, REFRESH_INTERVAL);
  
  function fetchData() {
    try {
      const data = QueueManager.getQueueData();
      displayQueue(data);
      updateSummary(data);
    } catch (error) {
      showError(error);
    }
  }
  
  /**
   * 件数サマリー更新
   */
  function updateSummary(data) {
    const valid = data.filter(r => r && r.status);
    const waiting = valid.filter(r => r.status === QueueManager.STATUS_WAITING).length;
    const appraising = valid.filter(r => r.status === QueueManager.STATUS_APPRAISING).length;
    const completed = valid.filter(r => r.status === QueueManager.STATUS_COMPLETED).length;
    
    $('#count-waiting').text(`${waiting}組`);
    $('#count-appraising').text(`${appraising}組`);
    $('#count-completed').text(`${completed}組`);
  }
  
  /**
   * キュー表示
   */
  function displayQueue(data) {
    try {
      const $displayList = $('#queue-display');
      const $loadingDiv = $('#loading-message');
      
      const validData = data.filter(row =>
        row && row.number && row.status &&
        [QueueManager.STATUS_WAITING, 
         QueueManager.STATUS_APPRAISING, 
         QueueManager.STATUS_COMPLETED].includes(row.status)
      );
      
      // 番号順にソート
      validData.sort((a, b) => a.number - b.number);
      
      if (validData.length === 0) {
        $loadingDiv.html(`<p class="empty-message">現在、お待ちの方はいらっしゃいません。</p>`);
        $loadingDiv.show();
        $displayList.html('');
        return;
      }
      
      $loadingDiv.hide();
      $displayList.html('');
      
      validData.forEach(row => {
        const number = row.number;
        const status = row.status;
        
        let statusClass = '';
        if (status === QueueManager.STATUS_WAITING) {
          statusClass = 'status-waiting';
        } else if (status === QueueManager.STATUS_APPRAISING) {
          statusClass = 'status-appraising';
        } else if (status === QueueManager.STATUS_COMPLETED) {
          statusClass = 'status-completed';
        }
        
        const $listItem = $('<li>')
          .addClass(`queue-item ${statusClass}`)
          .html(`
            <span class="card-number">${number}</span>
            <span class="card-status">${status}</span>
          `);
        
        $displayList.append($listItem);
      });
    } catch (e) {
      showError(e);
    }
  }
  
  /**
   * エラー表示
   */
  function showError(error) {
    const $loadingDiv = $('#loading-message');
    $loadingDiv.html(`
      <div class="error-message">
        <strong>データの読み込みに失敗しました。</strong>
        <p style="margin: 8px 0 0 0; font-size: 0.9em;">${error.message || 'エラーが発生しました'}</p>
      </div>
    `);
    $loadingDiv.show();
    $('#queue-display').html('');
    console.error('エラー:', error);
  }
});