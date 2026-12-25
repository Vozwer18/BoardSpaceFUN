// Each row begins at a corner. Shared corners occur only once in the route.
const fourSeatRoutes = (() => {
  const start = { type: "start" },
    jail = { type: "jail" },
    event = { type: "event" },
    travel = { type: "travel" },
    tax = { type: "tax" },
    chance = { type: "chance" };
  const resort = (vi, en = vi) => ({
    type: "resort",
    name: L(en, vi),
    stone: 0,
  });
  // Element IDs are shared with the artwork and abilities. Water comes before fire here.
  const element = (stone) => ({ type: "resort", name: elements[stone], stone });
  const city = (vi, en = vi) => ({ type: "city", name: L(en, vi) });
  const hanoi = { ...city("Hà Nội", "Hanoi"), mausoleum: true };

  // prettier-ignore
  const routes = [
    [
      start, "Reykjavík", "Oslo", "Stockholm", resort("Reynisfjara"), "Copenhagen", "London", "Dublin",
      jail, "Amsterdam", "Vienna", "Brussels", chance, "Berlin", resort("Grande Plage"), "Paris",
      event, "Venice", resort("Navagio"), "Lisbon", chance, "Barcelona", "Rome", "Milan",
      travel, resort("Sunny Beach"), "Moscow", "Saint Petersburg", chance, "Budapest", tax, "Prague",
    ],
    [
      start, "Lai Châu", "Điện Biên", "Lào Cai", resort("Sầm Sơn"), "Hòa Bình", "Phú Thọ", "Thái Nguyên",
      jail, "Bắc Ninh", "Hải Phòng", "Ninh Bình", chance, "Quảng Ninh", resort("Vịnh Hạ Long","Ha Long Bay"), "Hà Giang",
      event, "Thanh Hóa", "Nghệ An", "Hà Tĩnh", chance, "Đà Nẵng", resort("Mỹ Khê"), "Huế",
      travel, "Vĩnh Long", tax, "Cà Mau", chance, city("TP.HCM","Ho Chi Minh City"), resort("Phú Quốc"), hanoi,
    ],
    [
      start, "Shadewick", "Grimford", "Ashveil", element(0), "Mirefall", "Bonewell", "Specterly",
      jail, "Hauntley", "Gloamere", "Nightport", chance, "Hollowcrest", element(1), "Wraithby",
      event, "Ravenmoor", element(3), "Cindergrave", chance, "Mistholm", "Duskmere", "Dreadfen",
      travel, element(2), "Gravewick", "Mournstead", chance, "Vesperfall", tax, "Duskhollow",
    ],
    [
      start, city("Biện Kinh","Bianjing"), city("Lâm An","Lin’an"), city("Kim Lăng","Jinling"), resort("Tử Cấm Thành","Forbidden City"), city("Tô Châu","Suzhou"), city("Tuyền Châu","Quanzhou"), city("Tây An","Xi’an"),
      jail, city("Giang Lăng","Jiangling"), city("Hàm Đan","Handan"), city("Lâm Truy","Linzi"), chance, city("Hội Kê","Kuaiji"), resort("Mạc Cao","Mogao Caves"), city("Hồ Bắc","Hubei"),
      event, city("Thành Đô","Chengdu"), city("Vân Nam","Yunnan"), city("Giang Tô","Jiangsu"), chance, city("Thiểm Tây","Shaanxi"), resort("Binh Mã Dũng","Terracotta Army"), city("Phúc Kiến","Fujian"),
      travel, city("Thượng Hải","Shanghai"), tax, city("Quảng Đông","Guangdong"), chance, city("Kinh Châu","Jingzhou"), resort("Vạn Lý Trường Thành","Great Wall"), city("Bắc Kinh","Beijing"),
    ],
  ];
  return routes.map((route) =>
    route.map((stop) => (typeof stop === "string" ? city(stop) : stop)),
  );
})();

// Provisional extensions for the larger boards, in traversal order.
const extraResorts = [
  ["La Concha", "Marinha", "Zlatni Rat"],
  ["Cửa Lò", "Lăng Cô", "Bãi Sao"],
  elements.slice(4),
  [
    L("Summer Palace", "Di Hòa Viên"),
    L("Longmen Grottoes", "Long Môn"),
    L("Temple of Heaven", "Thiên Đàn"),
  ],
];
const extraCities = [
  "Athens Madrid Munich Florence Porto Lyon Zurich Riga Tallinn Helsinki Kraków Bruges Bern Naples Warsaw".split(
    " ",
  ),
  [
    "Đà Lạt",
    "Cần Thơ",
    "Nha Trang",
    "Vũng Tàu",
    "Quy Nhơn",
    "Bến Tre",
    "Cao Bằng",
    "Sơn La",
    "Lạng Sơn",
    "Quảng Trị",
    "Bạc Liêu",
    "Hà Nam",
    "Kon Tum",
    "Tây Ninh",
    "Đồng Hới",
  ],
  "Moonveil Thornford Emberfall Mistvale Starfen Frostmere Ashkeep Skyreach Silverden Driftmoor Gloomspire Nightvale Oakheart Duskport Runehaven".split(
    " ",
  ),
  [
    L("Luoyang", "Lạc Dương"),
    L("Chang’an", "Trường An"),
    L("Hangzhou", "Hàng Châu"),
    L("Guilin", "Quế Lâm"),
    L("Nanjing", "Nam Kinh"),
    L("Dali", "Đại Lý"),
    L("Qinghai", "Thanh Hải"),
    L("Fuzhou", "Phúc Châu"),
    L("Ningbo", "Ninh Ba"),
    L("Luoyuan", "La Nguyên"),
    L("Jinan", "Tế Nam"),
    L("Hanzhong", "Hán Trung"),
    L("Pingyao", "Bình Dao"),
    L("Lanzhou", "Lan Châu"),
    L("Dunhuang", "Đôn Hoàng"),
  ],
];

function boardRoute(world, players) {
  const base = fourSeatRoutes[world];
  if (players === 4) return base;
  const cities = base.filter((c) => c.type === "city");
  const resorts = base.filter((c) => c.type === "resort");
  const asLabel = (value) => (typeof value === "string" ? () => value : value);
  for (const name of extraCities[world])
    cities.push({ type: "city", name: asLabel(name) });
  for (const name of extraResorts[world])
    resorts.push({
      type: "resort",
      name: asLabel(name),
      stone: world === 2 ? resorts.length : 0,
    });
  const route = [];
  const corners = ["start", "jail", "event", "travel", "tax", "gift"];
  for (let side = 0; side < players; side++) {
    route.push({ type: corners[side] }, resorts.shift(), cities.shift());
    // On the pentagon, two additional shrines take the first and last card slots.
    const shrine = players === 5 && world === 2 && (side === 0 || side === 4);
    route.push(shrine ? resorts.shift() : { type: "chance" });
    route.push(cities.shift(), cities.shift(), cities.shift());
  }
  if (players === 6) {
    for (let path = 1; path <= 2; path++) {
      for (let j = 1; j < crossingCells - 1; j++) {
        if (j === 3) route.push({ type: "chance" });
        else if (j === 7) route.push({ type: "tax" });
        else if (path === 1 && j === 5) route.push(resorts.shift());
        else route.push(cities.shift());
      }
    }
  }
  return route;
}
