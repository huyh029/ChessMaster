export class CommunityController {
  static async getDashboard(req, res) {
    // TODO: replace mock with real DB queries when models are ready
    const payload = {
      friends: [
        { id: "f1", name: "Minh Nguyen", status: "online", rating: 1450, rank: "Silver" },
        { id: "f2", name: "Thu Ha", status: "offline", rating: 1620, rank: "Gold" },
        { id: "f3", name: "An Vo", status: "online", rating: 1750, rank: "Platinum" },
      ],
      clubs: [
        { id: "c1", name: "Blitz Lovers", members: 124, tagline: "3+0, 5+0 hàng ngày", badge: "BLZ" },
        { id: "c2", name: "Endgame Lab", members: 86, tagline: "Nghệ thuật tàn cuộc", badge: "END" },
        { id: "c3", name: "Opening Prep", members: 210, tagline: "Caro-Kann, Sicilian, London", badge: "OPN" },
      ],
      threads: [
        { id: "t1", title: "Phòng thủ Sicilian: nên chơi Najdorf hay Taimanov?", author: "Huy Tran", replies: 12, tag: "Khai cuộc" },
        { id: "t2", title: "Bị bí ý tưởng trung cuộc, nên làm gì?", author: "Lan Pham", replies: 7, tag: "Chiến thuật" },
        { id: "t3", title: "Chia sẻ PGN giải tuần rồi", author: "Khoa Le", replies: 4, tag: "Chia sẻ" },
      ],
      members: [
        { id: "m1", name: "Quang Le", rank: "Diamond", rating: 1900, games: 820 },
        { id: "m2", name: "Bao Tran", rank: "Platinum", rating: 1720, games: 540 },
        { id: "m3", name: "Hoang Nam", rank: "Gold", rating: 1610, games: 430 },
      ],
      blogs: [
        { id: "b1", title: "Caro-Kann: ý tưởng cốt lõi", author: "Minh", link: "#", highlight: "Biến Advance & Classical" },
        { id: "b2", title: "Kinh nghiệm blitz 3+0", author: "Ha", link: "#", highlight: "Giữ back rank an toàn" },
        { id: "b3", title: "Endgame xe: bridge Lucena", author: "An", link: "#", highlight: "Kỹ thuật đặt cầu" },
      ],
    };

    return res.json({ success: true, ...payload });
  }
}

export default CommunityController;
