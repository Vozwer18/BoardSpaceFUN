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

// Group numbers follow the printed routes. A shared corner occurs only once.
const largeRoutes = (() => {
  const city = (number, name) => ({
    type: "city",
    group: number - 1,
    name: L(name, name),
  });
  const resort = (name) => ({ type: "resort", stone: 0, name: L(name, name) });
  const element = (stone) => ({ type: "resort", stone, name: elements[stone] });
  const hanoi = {
    ...city(9, "Hà Nội"),
    name: L("Hanoi", "Hà Nội"),
    mausoleum: true,
  };
  const [start, chance, tax, jail, event, travel] = [
    "start",
    "chance",
    "tax",
    "jail",
    "event",
    "travel",
  ].map((type) => ({ type }));

  // prettier-ignore
  const five = [
    [
      start, resort("Sunny Beach"), city(1, "Plovdiv"), city(1, "Veliko Tarnovo"), chance, city(2, "Cluj-Napoca"), city(2, "Timișoara"),
      city(2, "Brașov"), city(3, "Split"), chance, city(3, "Zadar"), tax, city(4, "Kraków"), city(4, "Gdańsk"),
      jail, city(5, "Thessaloniki"), resort("Dubrovnik"), city(5, "Patras"), city(5, "Heraklion"), chance, resort("Santorini"),
      event, city(6, "Brno"), city(6, "Ostrava"), city(6, "Plzeň"), chance, city(7, "Salzburg"), city(7, "Innsbruck"),
      travel, city(8, "Munich"), tax, city(8, "Frankfurt"), city(9, "Paris"), resort("Mykonos"), city(9, "London"),
    ],
    [
      start, resort("Sầm Sơn"), city(1, "Thanh Hóa"), city(1, "Gia Lai"), chance, city(2, "Lâm Đồng"), city(2, "Nghệ An"),
      city(2, "Hà Tĩnh"), city(3, "Huế"), chance, city(3, "Đà Nẵng"), tax, city(4, "Hưng Yên"), city(4, "Ninh Bình"),
      jail, city(5, "Bắc Ninh"), resort("Vịnh Hạ Long"), city(5, "Quảng Ninh"), city(5, "Hải Phòng"), chance, resort("Nha Trang"),
      event, city(6, "Phú Thọ"), city(6, "Tuyên Quang"), city(6, "Lào Cai"), chance, city(7, "Bến Tre"), city(7, "Vĩnh Long"),
      travel, city(8, "Đồng Tháp"), tax, city(8, "Cà Mau"), city(9, "TP.HCM"), resort("Phú Quốc"), hanoi,
    ],
    [
      start, element(0), city(1, "Ngõ Bụi Sao"), city(1, "Chợ Mộng Du"), chance, city(2, "Cầu Vồng Lạnh"), city(2, "Vườn Dạ Quang"),
      city(2, "Tháp Gió"), city(3, "Bến Tàu Mây"), chance, city(3, "Phố Đèn Lồng"), tax, city(4, "Quảng trường Pha Lê"), city(4, "Hang Nhạc Nước"),
      jail, city(5, "Cổng Tinh Vân"), element(1), city(5, "Khu Vườn Lơ Lửng"), city(5, "Đài Thiên Mã"), chance, element(3),
      event, city(6, "Rừng Nấm Phát Sáng"), element(2), city(6, "Lâu Đài Sương"), chance, city(7, "Chợ Phép Thuật"), city(7, "Đồi Kỳ Ảo"),
      travel, city(8, "Trạm Sao Băng"), tax, city(8, "Cung Điện Mây"), city(9, "Tháp Mặt Trăng"), element(4), city(9, "Cổng Bình Minh"),
    ],
    [
      start, resort("Tam Á"), city(1, "Nam Xương"), city(1, "Hợp Phì"), chance, city(2, "Phúc Châu"), city(2, "Hạ Môn"),
      city(2, "Tuyền Châu"), city(3, "Sơn Đông"), chance, city(3, "Vũ Hán"), tax, city(4, "Tây An"), city(4, "Thành Đô"),
      jail, city(5, "Nam Kinh"), resort("Quế Lâm"), city(5, "Tô Châu"), city(5, "Hàng Châu"), chance, resort("Lệ Giang"),
      event, city(6, "Thanh Đảo"), city(6, "Đại Liên"), city(6, "Thiên Tân"), chance, city(7, "Quảng Châu"), city(7, "Thâm Quyến"),
      travel, city(8, "Thượng Hải"), tax, city(8, "Bắc Kinh"), city(9, "Hồng Kông"), resort("Trương Gia Giới"), city(9, "Ma Cao"),
    ],
  ];
  // Each row begins at its entry corner. The first path in traversal
  // order is Ngang 2, then Ngang 1. Endpoints belong to the perimeter.
  // prettier-ignore
  const six = [
    [
      start, city(1, "Plovdiv"), city(1, "Brașov"), resort("Hvar"), city(2, "Gjirokastër"), city(2, "Ohrid"), chance,
      jail, city(3, "Lucerne"), resort("Ksamil"), city(3, "Verona"), chance, city(4, "Bergen"), city(4, "Luxembourg City"),
      city(4, "Reykjavík"), resort("Santorini"), city(5, "Kraków"), city(5, "Porto"), city(5, "Seville"), tax, chance,
      travel, city(6, "Oslo"), resort("Mallorca"), city(6, "Stockholm"), resort("Madeira"), city(7, "Zurich"), city(7, "Copenhagen"),
      event, city(8, "Prague"), city(8, "Istanbul"), city(8, "Budapest"), chance, city(9, "Athens"), city(9, "Berlin"),
      tax, city(10, "Amsterdam"), city(10, "Venice"), chance, city(11, "London"), city(11, "Rome"), resort("Sardinia"),
      resort("Hawaii"), city(15, "Florence"), chance, city(15, "Hallstatt"), tax, city(16, "Sibiu"), city(16, "Madrid"), city(16, "Dublin"),
      city(12, "Bern"), city(12, "Veliko Tarnovo"), chance, city(13, "Vienna"), city(13, "Lisbon"), resort("Capri"), city(14, "Valencia"), city(14, "Barcelona"),
    ],
    [
      start, city(1, "Cao Bằng"), city(1, "Bắc Kạn"), resort("Phú Quốc"), city(2, "Lạng Sơn"), city(2, "Thái Nguyên"), chance,
      jail, city(3, "Thái Bình"), resort("Ninh Bình"), city(3, "Nam Định"), chance, city(4, "Vinh"), city(4, "Hà Tĩnh"),
      city(4, "Thanh Hóa"), resort("Hội An"), city(5, "Đồng Hới"), city(5, "Đông Hà"), city(5, "Tam Kỳ"), tax, chance,
      travel, city(6, "Pleiku"), resort("Hạ Long"), city(6, "Buôn Ma Thuột"), resort("Đà Lạt"), city(7, "Quy Nhơn"), city(7, "Tuy Hòa"),
      event, city(8, "Long Xuyên"), city(8, "Cần Thơ"), city(8, "Cà Mau"), chance, city(9, "Biên Hòa"), city(9, "Thủ Dầu Một"),
      tax, city(10, "Đà Nẵng"), city(10, "Hải Phòng"), chance, {...hanoi,group:10}, city(11, "TP. Hồ Chí Minh"), resort("Sa Pa"),
      resort("Mũi Né"), city(15, "Kon Tum"), chance, city(15, "Gia Nghĩa"), tax, city(16, "Thành Cổ Loa"), city(16, "Hoàng thành Thăng Long"), city(16, "Đại Nội Huế"),
      city(12, "Bắc Ninh"), city(12, "Hải Dương"), chance, city(13, "Điện Biên Phủ"), city(13, "Sơn La"), resort("Nha Trang"), city(14, "Bến Tre"), city(14, "Vĩnh Long"),
    ],
    [
      start, city(1, "Vân Khởi Trấn"), city(1, "Bình Minh Thành"), element(4), city(2, "Mộc Ảnh Thôn"), city(2, "Hồ Tĩnh Lặng"), chance,
      jail, city(3, "Tháp Tinh Quang"), element(0), city(3, "Trấn Lưu Ly"), chance, city(4, "Núi Sấm"), city(4, "Thung Lũng Sắt"),
      city(4, "Băng Phong Thành"), element(3), city(5, "Long Môn"), city(5, "Cảng Tro Tàn"), city(5, "Đồi Mặt Trời"), tax, chance,
      travel, city(6, "Đêm Vĩnh Cửu"), element(2), city(6, "Vịnh Bạc"), element(1), city(7, "Cổng Cổ Ngữ"), city(7, "Gió Biển"),
      event, city(8, "Thành Hắc Diệu"), city(8, "Ngã Tư Định Mệnh"), city(8, "Song Hà"), chance, city(9, "Thánh Địa Ảo Thuật"), city(9, "Pháo Đài U Tối"),
      tax, city(10, "Thành Gió"), city(10, "Đầm Pha Lê"), chance, city(11, "Vương Miện Thành"), city(11, "Đế Đô"), element(5),
      element(7), city(15, "Thành Nghệ Thuật"), chance, city(15, "Hồ Gương"), tax, city(16, "Cổng Bóng Tối"), city(16, "Thung Lũng Đỏ"), city(16, "Rừng Ngọc Lục Bảo"),
      city(12, "Cảng Vàng"), city(12, "Lâu Đài Cao"), chance, city(13, "Thành Hòa Âm"), city(13, "Gió Đại Dương"), element(6), city(14, "Đồi Ánh Dương"), city(14, "Cảng Bình Minh"),
    ],
    [
      start, city(1, "Nam Xương"), city(1, "Hợp Phì"), resort("Tam Á"), city(2, "Trịnh Châu"), city(2, "Tế Nam"), chance,
      jail, city(3, "Phúc Châu"), resort("Quế Lâm"), city(3, "Hạ Môn"), chance, city(4, "Côn Minh"), city(4, "Nam Ninh"),
      city(4, "Quý Dương"), resort("Lệ Giang"), city(5, "Trường Sa"), city(5, "Vũ Hán"), city(5, "Trùng Khánh"), tax, chance,
      travel, city(6, "Tây An"), resort("Trương Gia Giới"), city(6, "Thành Đô"), resort("Cửu Trại Câu"), city(7, "Thiên Tân"), city(7, "Nam Kinh"),
      event, city(8, "Tô Châu"), city(8, "Vô Tích"), city(8, "Ninh Ba"), chance, city(9, "Quảng Châu"), city(9, "Thâm Quyến"),
      tax, city(10, "Thượng Hải"), city(10, "Bắc Kinh"), chance, city(11, "Hồng Kông"), city(11, "Ma Cao"), resort("Hoàng Sơn"),
      resort("Đại Lý"), city(15, "Urumqi"), chance, city(15, "Hohhot"), tax, city(16, "Vạn Lý Trường Thành"), city(16, "Tử Cấm Thành"), city(16, "Di Hòa Viên"),
      city(12, "Đài Bắc"), city(12, "Cao Hùng"), chance, city(13, "Đôn Hoàng"), city(13, "Lhasa"), resort("Hàng Châu"), city(14, "Thẩm Dương"), city(14, "Cáp Nhĩ Tân"),
    ],
  ];
  return { 5: five, 6: six };
})();

function boardRoute(world, players) {
  return players === 4 ? fourSeatRoutes[world] : largeRoutes[players][world];
}

function cornerIndices(world, players) {
  if (players === 4) return [0, 8, 16, 24];
  if (players === 6) return [0, 7, 14, 21, 28, 35];
  // The Vietnamese event is at 3/4. The other boards put a resort there.
  return [0, 7, 14, world === 1 ? 21 : 20, 28];
}
