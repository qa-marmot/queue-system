/**
 * スタッフ向け管理画面のスクリプト
 */

$(document).ready(function() {
  const WARNING_MINUTES = 20;
  let toastTimer;
  
  // イベントリスナー設定
  $('#btn-add').on('click', handleAddNew);
  $('#btn-clear').on('click', handleClearCompleted);
  $('#btn-refresh').on('click', fetchData);
  
  // 初回読み込み
  fetchData();
  
  // 定期的に更新（60秒ごと）
  setInterval(fetchData, 60000);
  
  /**
   * ローディング表示制御
   */
  function showLoading(show) {
    $('#loading-overlay').css('display', show ? 'flex' : 'none');
    $('.btn, .action-btn').prop('disabled', show);
  }
  
  /**
   * トースト通知表示
   */
  function showToast(message, type = 'success') {
    const $toast = $('#toast');
    $toast.text(message);
    $toast.attr('class', `show ${type}`);
    
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      $toast.removeClass('show');
    }, 3000);
  }
  
  /**
   * データ取得
   */
  function fetchData() {
    showLoading(true);
    try {
      const data = QueueManager.getQueueData();
      displayList(data);
    } catch (error) {
      showError(error);
    }
  }
  
  /**
   * アクション成功時の処理
   */
  function onActionSuccess(result, operationType) {
    if (result && result.error) {
      showError({ message: result.error });
    } else {
      let successMessage = '操作が完了しました。';
      
      if (operationType === 'add' && result.number) {
        successMessage = `新規顧客 (番号 ${result.number}) を追加しました。`;
      } else if (operationType === 'update' && result.number) {
        successMessage = `番号 ${result.number} を「${result.newStatus}」に更新しました。`;
      } else if (operationType === 'clear') {
        successMessage = `${result.deletedCount}件の完了項目を削除しました。`;
      } else if (operationType === 'delete' && result.number) {
        successMessage = `番号 ${result.number} を削除しました。`;
      }
      
      showToast(successMessage, 'success');
      fetchData();
    }
  }
  
  /**
   * リスト表示
   */
  function displayList(data) {
    const $listBody = $('#list-body');
    $listBody.html('');
    
    // 番号順にソート
    data.sort((a, b) => a.number - b.number);
    
    const now = new Date();
    
    if (data.length === 0) {
      $listBody.html('<tr><td colspan="4" style="text-align:center; padding: 20px;">データがありません。</td></tr>');
    }
    
    data.forEach(row => {
      const number = row.number;
      const timestampStr = row.timestamp;
      const status = row.status;
      
      const receptionTime = new Date(timestampStr);
      const timeString = receptionTime.toLocaleTimeString('ja-JP', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
      
      const waitMinutes = Math.floor((now - receptionTime) / (1000 * 60));
      const waitTimeClass = waitMinutes >= WARNING_MINUTES ? 'wait-time warning' : 'wait-time';
      const waitTimeDisplay = status !== QueueManager.STATUS_COMPLETED ? 
        `<span class="${waitTimeClass}">(${waitMinutes}分経過)</span>` : '';
      
      const $tr = $('<tr>').attr('data-status', status);
      
      let actionButtons = '';
      if (status === QueueManager.STATUS_WAITING) {
        actionButtons += `<button class="action-btn btn-start" data-number="${number}" data-status="${QueueManager.STATUS_APPRAISING}">
                          <i class="material-icons">play_arrow</i>案内開始
                        </button>`;
      } else if (status === QueueManager.STATUS_APPRAISING) {
        actionButtons += `<button class="action-btn btn-complete" data-number="${number}" data-status="${QueueManager.STATUS_COMPLETED}">
                          <i class="material-icons">check_circle</i>完了
                        </button>`;
      }
      
      actionButtons += `<button class="action-btn btn-delete" data-number="${number}">
                        <i class="material-icons">delete_outline</i>削除
                        </button>`;
      
      $tr.html(`
        <td data-label="番号"><div class="number-badge">${number}</div></td>
        <td data-label="受付時間">
          ${timeString}<br>
          ${waitTimeDisplay}
        </td>
        <td data-label="ステータス"><span class="status-text">${status}</span></td>
        <td data-label="操作"><div class="actions">${actionButtons}</div></td>
      `);
      
      $listBody.append($tr);
    });
    
    // イベントリスナーを設定
    $('.btn-start, .btn-complete').on('click', function() {
      const number = $(this).data('number');
      const newStatus = $(this).data('status');
      handleUpdateStatus(number, newStatus);
    });
    
    $('.btn-delete').on('click', function() {
      const number = $(this).data('number');
      handleDelete(number);
    });
    
    showLoading(false);
  }
  
  /**
   * ステータス更新
   */
  function handleUpdateStatus(number, newStatus) {
    showLoading(true);
    try {
      const result = QueueManager.updateStatus(number, newStatus);
      onActionSuccess(result, 'update');
    } catch (error) {
      showError(error);
    }
  }
  
  /**
   * 新規追加
   */
  function handleAddNew() {
    const inputNumberStr = prompt('受付番号を入力してください:', '');
    
    if (inputNumberStr === null || inputNumberStr.trim() === '') {
      return;
    }
    
    const inputNumber = parseInt(inputNumberStr, 10);
    if (isNaN(inputNumber) || inputNumber <= 0) {
      showToast('無効な番号です。正の数値を入力してください。', 'error');
      return;
    }
    
    showLoading(true);
    try {
      const result = QueueManager.addNewCustomer(inputNumber);
      onActionSuccess(result, 'add');
    } catch (error) {
      showError(error);
    }
  }
  
  /**
   * 完了をクリア
   */
  function handleClearCompleted() {
    if (confirm('「完了」の項目をすべて削除します。\nよろしいですか？')) {
      showLoading(true);
      try {
        const result = QueueManager.clearCompleted();
        onActionSuccess(result, 'clear');
      } catch (error) {
        showError(error);
      }
    }
  }
  
  /**
   * 削除
   */
  function handleDelete(number) {
    if (confirm(`番号 ${number} を本当に削除しますか？\n(ステータスに関わらず削除され、元に戻せません)`)) {
      showLoading(true);
      try {
        const result = QueueManager.deleteCustomer(number);
        onActionSuccess(result, 'delete');
      } catch (error) {
        showError(error);
      }
    }
  }
  
  /**
   * エラー表示
   */
  function showError(error) {
    showLoading(false);
    showToast('エラーが発生しました: ' + (error.message || 'エラー'), 'error');
    console.error('エラー:', error);
  }
});
