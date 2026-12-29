// Hộp "Dữ liệu và phương pháp": mô tả ngắn theo lối bài báo khoa học, tài liệu tham khảo và giấy phép ở cuối.
import { NGUONG } from './xet-rung.js';
const so = n => n.toLocaleString('vi-VN'), a = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
// tài liệu tham khảo, đánh số theo thứ tự được dẫn trong bài
const TL = [
  ['eu', `Nghị viện châu Âu và Hội đồng Liên minh châu Âu (2023). Regulation (EU) 2023/1115 on the making available on the Union market and the export from the Union of certain commodities and products associated with deforestation and forest degradation. ${a('https://eur-lex.europa.eu/eli/reg/2023/1115/oj', 'eur-lex.europa.eu')}`],
  ['gfc', `Bourgoin, C., Achard, F., Beuchle, R. và cộng sự (2026). Global map of forest cover 2020, version 4. European Commission, Joint Research Centre [Dataset]. ${a('https://doi.org/10.2905/JRC.3KATEH8', 'doi:10.2905/JRC.3KATEH8')}`],
  ['gfcb', `Bourgoin, C. và cộng sự (2026). GFC2020: a global map of forest land use for year 2020 to support the EU Deforestation Regulation. Earth System Science Data, 18, 1331. ${a('https://doi.org/10.5194/essd-18-1331-2026', 'doi:10.5194/essd-18-1331-2026')}`],
  ['tmf', `Vancutsem, C. và cộng sự (2021). Long-term (1990-2019) monitoring of forest cover changes in the humid tropics. Science Advances, 7(10), eabe1603. ${a('https://doi.org/10.1126/sciadv.abe1603', 'doi:10.1126/sciadv.abe1603')}`],
  ['forty', `Neumann, M., Raichuk, A., Potapov, P. và cộng sự (2026). Global forest typology at 10-meter resolution for forest and land-use monitoring. ${a('https://doi.org/10.31223/X58R27', 'doi:10.31223/X58R27')}`],
  ['han', `Hansen, M. C. và cộng sự (2013). High-resolution global maps of 21st-century forest cover change. Science, 342(6160), 850-853. ${a('https://doi.org/10.1126/science.1244693', 'doi:10.1126/science.1244693')}`],
  ['whisp', `FAO. Whisp: What is in that plot? Open Foris. ${a('https://www.openforis.org/whisp/', 'openforis.org/whisp')}`],
  ['vn', `Bộ Tài nguyên và Môi trường (2007). Quyết định số 05/2007/QĐ-BTNMT ngày 27/02/2007 về sử dụng hệ thống tham số tính chuyển giữa Hệ tọa độ quốc tế WGS-84 và Hệ tọa độ quốc gia VN-2000.`],
  ['giz', `GIZ (2026). Sử dụng bản đồ độ che phủ rừng quốc gia và toàn cầu để đánh giá rủi ro mất rừng trong bối cảnh EUDR. Nghiên cứu điển hình tại Việt Nam.`]
];
const d = (...k) => `<sup class="dan">[${k.map(q => TL.findIndex(t => t[0] === q) + 1).join(', ')}]</sup>`;
// giấy phép từng nguồn; dòng Esri chỉ có khi trang dùng ảnh Esri
const GP = esri => [
  ['JRC GFC2020 V4, TMF v1_2025', 'Ủy ban châu Âu, sử dụng tự do kèm ghi nguồn', 'https://forobs.jrc.ec.europa.eu/'],
  ['Hansen GFC v1.13', 'CC BY 4.0. Nguồn: Hansen, UMD, Google, USGS, NASA', 'https://storage.googleapis.com/earthenginepartners-hansen/GFC-2025-v1.13/download.html'],
  ['ForTy 2020', 'CC BY 4.0. Google', 'https://source.coop/epoch/forest-typology-2020'],
  ['Ảnh Sentinel-2', 'Contains modified Copernicus Sentinel data 2020-2021, 2025-2026', 'https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice'],
  ['ESA WorldCover S2 2020', 'CC BY 4.0. ESA WorldCover project, contains modified Copernicus Sentinel data (2020)', 'https://esa-worldcover.org'],
  ...(esri ? [['Esri World Imagery', 'Powered by Esri. Nguồn: Esri, Vantor, Earthstar Geographics, and the GIS User Community', 'https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9']] : []),
  ['Ranh giới hành chính, đường, tên thôn làng', 'ODbL 1.0. © OpenStreetMap contributors, Overture Maps Foundation', 'https://docs.overturemaps.org/attribution/'],
  ['Ranh tỉnh, huyện trước 1/7/2025', 'CC BY 3.0 IGO. geoBoundaries, OCHA', 'https://www.geoboundaries.org'],
  ['Leaflet 1.9.4', 'BSD 2-Clause', 'https://leafletjs.com']
];
const bang = (dau, ds) => `<div class="cuon"><table><thead><tr>${dau.map(t => `<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${ds.map(r => `<tr>${r.map((t, i) => i ? `<td data-d="${dau[i]}">${t}</td>` : `<th scope="row">${t}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;

export const noiDung = o => noi(o).replace(/((?:19|20)\d\d-(?:19|20)\d\d)/g, '<span class="nb">$1</span>').replace(/(\d) (ha|m|km)(?![\wÀ-ỹ])/g, '$1\u00a0$2');
const noi = ({ esri }) => `
<p class="mo-dau">Công cụ đối chiếu ranh giới thửa đất với các bộ dữ liệu viễn thám về rừng để sàng lọc nguy cơ mất rừng sau ngày 31/12/2020, mốc tham chiếu của Quy định (EU) 2023/1115 (EUDR)${d('eu')}. Phạm vi áp dụng gồm Gia Lai, Đắk Lắk, Lâm Đồng và Quảng Ngãi theo địa giới hành chính từ ngày 1/7/2025.</p>

<h3>1. Dữ liệu</h3>
${bang(['Nội dung', 'Bộ dữ liệu', 'Độ phân giải'], [
  ['Hiện trạng rừng, 2020', `GFC2020 V4, Trung tâm Nghiên cứu chung (JRC)${d('gfc', 'gfcb')}`, '10 m'],
  ['Rừng ẩm nhiệt đới, 1990-2025', `Tropical Moist Forest v1_2025, JRC${d('tmf')}`, '30 m'],
  ['Phân loại rừng và cây lâu năm, 2020', `ForTy, Google${d('forty')}`, '10 m'],
  ['Mất tán cây hằng năm, 2001-2025', `Global Forest Change v1.13, Đại học Maryland${d('han')}`, '30 m'],
  ['Ảnh nền', `Sentinel-2 quanh thời điểm 12/2020 và đầu năm 2026${esri ? '; Esri World Imagery khi phóng gần' : ''}`, esri ? '10 m; dưới 1 m' : '10 m']
])}

<h3>2. Phương pháp</h3>
<p>Một điểm ảnh được xem là rừng năm 2020 khi GFC2020 hoặc TMF phân loại là rừng. Diện tích nghi mất rừng là phần giao giữa lớp rừng này và lớp mất tán cây giai đoạn 2021-2025. ForTy được dùng để kiểm tra chéo và để nhận diện cây lâu năm như cà phê, cao su, cây ăn quả. Cách kết hợp nhiều nguồn dựa trên nguyên tắc hội tụ bằng chứng của FAO Whisp${d('whisp')}.</p>
<p>Thửa đất được lấy mẫu theo lưới đều, bước lưới không quá 10 m đối với thửa dưới 3.000 ha; diện tích từng lớp được ước tính từ tỷ lệ điểm mẫu. Toạ độ VN-2000 được chuyển sang WGS-84 bằng bảy tham số do Bộ Tài nguyên và Môi trường ban hành${d('vn')}.</p>

<h3>3. Phân cấp rủi ro</h3>
${bang(['Mức', 'Điều kiện'], [
  ['<i style="background:#FF3B2F"></i>Cao', `Rừng năm 2020 mất tán cây trong giai đoạn 2021-2025 từ ${so(NGUONG.haMat)} ha hoặc từ ${NGUONG.tyLe * 100}% diện tích thửa`],
  ['<i style="background:#FFB020"></i>Cần xác minh', `Có mất tán cây trên đất rừng nhưng dưới ngưỡng trên; hoặc rừng năm 2020 chiếm từ ${so(NGUONG.haRung)} ha hay ${NGUONG.tyLe * 100}% diện tích; hoặc ForTy ghi nhận từ ${NGUONG.tyLe * 100}% là rừng`],
  ['<i style="background:#7DB84A"></i>Thấp', 'Không thuộc hai trường hợp trên']
])}
<p>Ngưỡng ${so(NGUONG.haRung)} ha tương ứng với diện tích tối thiểu trong định nghĩa rừng của EUDR (diện tích trên 0,5 ha, cây cao trên 5 m, độ tàn che trên 10%). Các ngưỡng còn lại do nhóm phát triển đề xuất và chưa qua thẩm định độc lập. Theo EUDR, thửa đất trên 4 ha phải khai báo vị trí bằng ranh giới đa giác.</p>

<h3>4. Giới hạn</h3>
<ul>
  <li>Kết quả có giá trị sàng lọc, không thay thế xác minh thực địa, hồ sơ đất đai hay thẩm định theo EUDR. GFC2020 là nguồn tham khảo, không có giá trị ràng buộc pháp lý.</li>
  <li>Độ chính xác khác nhau theo cảnh quan. Tại bốn xã thí điểm ở Quảng Trị, phiên bản 2 của GFC2020 đạt độ chính xác tổng thể khoảng 65%, trên 80% với rừng tự nhiên và thấp hơn rõ rệt ở rừng trồng phân mảnh${d('giz')}.</li>
  <li>Mất tán cây bao gồm cả khai thác rừng trồng theo chu kỳ, thiên tai và cháy, vì vậy không đồng nghĩa với phá rừng.</li>
  <li>Với thửa nhỏ hoặc hẹp, sai số ở rìa điểm ảnh 30 m có thể ảnh hưởng đáng kể đến kết quả.</li>
</ul>

<h3>5. Xử lý dữ liệu người dùng</h3>
<p>Tệp ranh đất và ranh tự vẽ được xử lý trên thiết bị của người dùng, không được gửi hay lưu trên máy chủ. Bản vẽ dở được lưu trong trình duyệt. ${esri ? 'Khi hiển thị ảnh nền, máy chủ của Esri nhận yêu cầu tải ảnh của khu vực đang xem. ' : ''}Đường dẫn chia sẻ có chứa toạ độ ranh đất.</p>

<h3>Tài liệu tham khảo</h3>
<ol class="tltk">${TL.map(t => `<li>${t[1]}</li>`).join('')}</ol>

<details><summary>Giấy phép dữ liệu và phần mềm</summary>
${bang(['Nguồn', 'Giấy phép, ghi công'], GP(esri).map(([n, g, u]) => [a(u, n), g]))}</details>
<p class="cuoi-hop">Công cụ do ${a('https://farmblock.vn/', 'FarmBlock')} phát triển, cung cấp miễn phí.</p>`;
