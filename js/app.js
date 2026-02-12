/**
 * 順番待ちシステム - 共通データ管理モジュール
 * localStorageを使用してデータを保存
 */

const QueueManager = {
  // ステータス定数
  STATUS_WAITING: '待機中',
  STATUS_APPRAISING: '案内中',
  STATUS_COMPLETED: '完了',
  
  // localStorageキー
  STORAGE_KEY: 'queueData',
  
  /**
   * データを取得
   */
  getQueueData() {
    try {
      const data = localStorage.getItem(this.STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('データ取得エラー:', e);
      return [];
    }
  },
  
  /**
   * データを保存
   */
  saveQueueData(data) {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      console.error('データ保存エラー:', e);
      return false;
    }
  },
  
  /**
   * 新しい顧客を追加
   */
  addNewCustomer(newNumber) {
    if (!newNumber || newNumber.toString().trim() === "") {
      return { error: '番号が入力されていません。' };
    }
    
    const data = this.getQueueData();
    
    // 番号の重複チェック
    const existing = data.find(item => 
      item.number == newNumber && item.status !== this.STATUS_COMPLETED
    );
    
    if (existing) {
      return { 
        error: `番号 [${newNumber}] は既に受付済み（${existing.status}）です。` 
      };
    }
    
    const newEntry = {
      number: parseInt(newNumber),
      timestamp: new Date().toISOString(),
      status: this.STATUS_WAITING
    };
    
    data.push(newEntry);
    
    if (this.saveQueueData(data)) {
      return {
        number: newEntry.number,
        timestamp: newEntry.timestamp,
        status: newEntry.status
      };
    } else {
      return { error: 'データの保存に失敗しました。' };
    }
  },
  
  /**
   * ステータスを更新
   */
  updateStatus(number, newStatus) {
    const validStatuses = [
      this.STATUS_WAITING, 
      this.STATUS_APPRAISING, 
      this.STATUS_COMPLETED
    ];
    
    if (validStatuses.indexOf(newStatus) === -1) {
      return { error: '無効なステータスです。' };
    }
    
    const data = this.getQueueData();
    const item = data.find(entry => entry.number == number);
    
    if (!item) {
      return { error: '指定された番号が見つかりません: ' + number };
    }
    
    item.status = newStatus;
    
    if (this.saveQueueData(data)) {
      return { 
        success: true, 
        number: number, 
        newStatus: newStatus 
      };
    } else {
      return { error: 'データの保存に失敗しました。' };
    }
  },
  
  /**
   * 完了したデータをクリア
   */
  clearCompleted() {
    const data = this.getQueueData();
    const beforeCount = data.length;
    const filteredData = data.filter(item => item.status !== this.STATUS_COMPLETED);
    const deletedCount = beforeCount - filteredData.length;
    
    if (this.saveQueueData(filteredData)) {
      return { 
        success: true, 
        deletedCount: deletedCount 
      };
    } else {
      return { error: 'データの保存に失敗しました。' };
    }
  },
  
  /**
   * 指定された番号の行を削除
   */
  deleteCustomer(number) {
    if (!number) {
      return { error: '番号が指定されていません。' };
    }
    
    const data = this.getQueueData();
    const index = data.findIndex(item => item.number == number);
    
    if (index === -1) {
      return { error: `番号 ${number} が見つかりません。` };
    }
    
    data.splice(index, 1);
    
    if (this.saveQueueData(data)) {
      return { 
        success: true, 
        number: number 
      };
    } else {
      return { error: 'データの保存に失敗しました。' };
    }
  },
  
  /**
   * データをリセット
   */
  resetData() {
    localStorage.removeItem(this.STORAGE_KEY);
  }
};

// グローバルに公開
window.QueueManager = QueueManager;
