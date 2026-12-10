export function pepLines(role, day, own, total, peer) {
  const [me, other] = role === "cin" ? ["Cin","Hìn"] : ["Hìn","Cin"];
  if (day < 0) return [
    `Đố ${me} nghĩ được câu ăn mừng đủ ngầu trước ngày xuất phát đấy.`,
    `Ngày 15/12 mới khai cuộc. Giờ ${me} rủ ${other} chọn bài nhạc ra sân đi!`,
    `Chưa đến ngày đua, còn kịp hẹn ${other} một kèo: ai xong trước được chọn phim nhé?`
  ];
  if (day > 75) return [`Hết 76 ngày rồi! ${me} chọn một khoảnh khắc đáng khoe nhất gửi ${other} đi.`, `Kèo cuối cho ${me}: đoán xem ${other} tự hào nhất về ngày nào?`];
  const peerDone = peer && peer.total > 0 && peer.done === peer.total;
  if (own === total && peerDone) return [`Cả Cin lẫn Hìn đều xong hôm nay. Trọng tài xin tuyên bố: hòa, cả hai đi ăn mừng!`, `Hai bảng đều kín dấu tích. Tối nay ai kể chuyện chiến thắng cho ai nghe đây?`];
  if (own === total) return [`${me} xong hết rồi! Gửi ${other} một cái high-five qua màn hình đi.`, `Hôm nay ${me} có quyền gáy nhẹ một câu. Nhẹ thôi nhé!`];
  if (peerDone) return [`${other} xong hết hôm nay rồi kìa. Còn ${me}, định để người ta gáy đến tối à?`, `${other} đã cán đích. ${me} còn ${total-own} việc, chọn việc dễ nhất xử trước nhé?`, `Bên ${other} kín dấu tích rồi. Đến lượt ${me} viết đoạn kết cho hôm nay đấy!`];
  if (own === total-1 && own > 0) return [`Còn đúng một ô thôi, ${me} ơi. Nó đang nhìn bạn, bạn cũng đang nhìn nó…`, `Một việc nữa là ${me} được gáy. Sân khấu đang chờ!`];
  if (peer?.done > 0) return [`${other} đã tích ${peer.done}/${peer.total} việc rồi. ${me} đáp lại bằng một dấu tích chứ?`, `Bảng của ${other} đang nhúc nhích kìa. Bên ${me} có pha đáp trả nào không?`];
  return [`Nếu lướt checklist mà lên cơ được thì ${me} khỏe lắm rồi. Chọn một việc làm thật nào!`, `Kèo nhỏ cho ${me}: làm xong một việc trước khi nghĩ ra lý do để mai làm.`, `Một dấu tích hôm nay đổi lấy quyền nhắn “thấy tui đỉnh chưa?” cho ${other}. Chơi không?`, `${me} ơi, checklist không biết tự tích đâu. Nó thử rồi.`];
}
