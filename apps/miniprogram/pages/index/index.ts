const app = getApp<{ globalData: { apiBase: string } }>();

Page({
  data: {
    healthText: '点击下方按钮测试（需后端与本机域名白名单）',
  },

  onTapPing() {
    const base = app.globalData.apiBase.replace(/\/$/, '');
    this.setData({ healthText: '请求中…' });
    wx.request({
      url: `${base}/api/v1/health`,
      method: 'GET',
      success: (res) => {
        this.setData({
          healthText: typeof res.data === 'object'
            ? JSON.stringify(res.data)
            : String(res.data),
        });
      },
      fail: (err) => {
        this.setData({
          healthText: `失败：${err.errMsg}。开发工具请勾选「不校验合法域名」。`,
        });
      },
    });
  },
});
