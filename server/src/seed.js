/** 开箱即用的演示数据，坐标为 GCJ-02（腾讯地图所需） */
const DAY = 24 * 60 * 60 * 1000;
const ago = (d) => new Date(Date.now() - d * DAY).toISOString();
const later = (d) => new Date(Date.now() + d * DAY).toISOString();

export function createSeedData() {
  const users = [
    { id: 'u-lin', nickname: '小林同学', token: 'demo-lin', createdAt: ago(400) },
    { id: 'u-zhe', nickname: '阿哲', token: 'demo-zhe', createdAt: ago(390) },
    { id: 'u-momo', nickname: 'Momo', token: 'demo-momo', createdAt: ago(300) },
    { id: 'u-zhou', nickname: '老周', token: 'demo-zhou', createdAt: ago(200) },
  ];

  const rows = [
    ['u-lin', '我第一次表白的长椅', '大三的冬天，哈气都在路灯下结成了雾。说完那句话我愣了三秒，她笑着递给我一杯热奶茶。', 'happy', 39.9928, 116.3387, '北京', '五道口 · 校门口长椅', [], false, null, 320],
    ['u-zhe', '外婆家老房子的位置', '拆迁前最后一个暑假，我在这里吃了最后一碗外婆做的番茄鸡蛋面。门牌号我还记得。', 'nostalgic', 31.2103, 121.4351, '上海', '武康路 · 老弄堂', [], false, null, 210],
    ['u-momo', '没说出口的再见', '那天你拖着箱子进了安检口，我站在原地很久。后来我们再也没见过。', 'regret', 23.1066, 113.3245, '广州', '广州塔 · 送别处', [], true, null, 150],
    ['u-zhou', '深夜食堂的最后一碗面', '加班到凌晨两点，老板总会说"来了啊，老位置"。现在那条街拆了。', 'grateful', 30.63, 104.06, '成都', '玉林路 · 小面馆', [], false, null, 120],
    ['u-lin', '西湖边吹风的那个傍晚', '考试结束的那天，我们绕着湖走了一圈，谁都没提毕业。', 'calm', 30.2501, 120.1498, '杭州', '西湖 · 断桥', [], false, null, 90],
    ['u-zhe', '第一次领工资的地方', '拿到第一笔实习工资，请自己在楼下吃了一顿很贵的火锅。', 'excited', 22.5301, 113.9502, '深圳', '海岸城 · 火锅店', [], false, null, 75],
    ['u-momo', '一个人的跨年夜', '烟花在江边炸开的时候，我给很多人发了消息，但没有一个人回。', 'lonely', 31.2401, 121.4901, '上海', '外滩 · 观景平台', [], true, null, 60],
    ['u-zhou', '和父亲最后一次钓鱼', '他那天话很少，却把鱼竿交到我手里。三年后我才明白那是什么意思。', 'nostalgic', 30.2701, 120.1201, '杭州', '文三路 · 河边', [], false, null, 45],
    ['u-lin', '拿到录取通知的那棵树下', '拆开信封的时候手在抖，抬头正好看见阳光穿过叶子。', 'happy', 39.9406, 116.3838, '北京', '后海 · 银杏树下', [], false, null, 30],
    ['u-zhe', '给十年后的自己', '如果你看到这条，说明十年过去了。希望你还敢做那些看起来很傻的事。', 'grateful', 39.9087, 116.3975, '北京', '天安门广场', [], false, later(365 * 3), 21],
    ['u-momo', 'avenue of stars', '和室友四个女生挤在一辆出租车里，唱了一路歌。', 'excited', 23.1201, 113.2501, '广州', '上下九', [], false, null, 14],
    ['u-zhou', '没赴约的那场雨', '她带了伞在楼下等了两个小时，我在楼上睡着了。', 'regret', 30.657, 104.08, '成都', '春熙路 · 旧咖啡馆', [], true, null, 9],
    ['u-lin', '搬迁前的最后一晚', '墙上的身高记录还在，从一米二到一米七五。', 'nostalgic', 31.3, 121.51, '上海', '大学路 · 旧公寓', [], false, later(365), 5],
    ['u-zhe', '今天天气很好', '只是想记住这个普通的周三下午。', 'calm', 22.54, 113.94, '深圳', '软件园 · 天台', [], false, null, 2],
  ];

  const stories = rows.map((row, i) => {
    // 坐标按地理习惯书写为「纬度, 经度」，此处按相同顺序解构
    const [authorId, title, content, emotion, lat, lng, city, address, photos, isAnonymous, revealAt, daysAgo] = row;
    const createdAt = ago(daysAgo);
    return {
      id: `seed-${i + 1}`,
      authorId,
      title,
      content,
      emotion,
      lng,
      lat,
      city,
      address,
      photos,
      isAnonymous: Boolean(isAnonymous),
      revealAt,
      createdAt,
      updatedAt: createdAt,
    };
  });

  return { users, stories };
}
