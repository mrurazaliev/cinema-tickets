import { hashPassword } from './auth.js';

// Real movies. Info and posters from TMDB (https://www.themoviedb.org), poster images served by TMDB.
const tmdb = (path) => `https://image.tmdb.org/t/p/w500/${path}`;

// ru/tj names for the genres used below (admins can edit them later)
export const genreNames = {
  'Sci-Fi': { ru: 'Фантастика', tj: 'Фантастика' },
  Adventure: { ru: 'Приключения', tj: 'Саргузашт' },
  Action: { ru: 'Боевик', tj: 'Амалиётӣ' },
  Drama: { ru: 'Драма', tj: 'Драма' },
  Animation: { ru: 'Мультфильм', tj: 'Мултфилм' },
  Crime: { ru: 'Криминал', tj: 'Ҷиноӣ' },
  Mystery: { ru: 'Детектив', tj: 'Детектив' },
  History: { ru: 'История', tj: 'Таърихӣ' },
  Fantasy: { ru: 'Фэнтези', tj: 'Фэнтези' },
  Comedy: { ru: 'Комедия', tj: 'Мазҳака' },
  Family: { ru: 'Семейный', tj: 'Оилавӣ' },
  Musical: { ru: 'Мюзикл', tj: 'Мюзикл' },
  Thriller: { ru: 'Триллер', tj: 'Триллер' },
};

const movies = [
  {
    id: 1, tmdbId: 693134, trailer: '_YUzQa_1RCE', title: 'Dune: Part Two', titleRu: 'Дюна: Часть вторая', genre: 'Sci-Fi • Adventure',
    year: 2024, duration: 166, ageLimit: '12+', rating: 8.1, poster: tmdb('6izwz7rsy95ARzTR3poZ8H6c5pp.jpg'),
    director: 'Denis Villeneuve', cast: 'Timothée Chalamet, Zendaya, Rebecca Ferguson, Javier Bardem',
    description: 'Paul Atreides unites with Chani and the Fremen while on a path of revenge against the conspirators who destroyed his family.',
    descriptionRu: 'Герцог Пол Атрейдес присоединяется к фременам, чтобы стать Муад Дибом, одновременно пытаясь остановить наступление войны.',
  },
  {
    id: 2, tmdbId: 558449, trailer: '4rgYUipGJNo', title: 'Gladiator II', titleRu: 'Гладиатор 2', genre: 'Action • Drama',
    year: 2024, duration: 148, ageLimit: '18+', rating: 6.6, poster: tmdb('2cxhvwyEwRlysAmRH4iodkvo0z5.jpg'),
    director: 'Ridley Scott', cast: 'Paul Mescal, Denzel Washington, Pedro Pascal, Connie Nielsen',
    description: 'Years after witnessing the death of Maximus, Lucius is forced to enter the Colosseum after his home is conquered by the tyrannical emperors of Rome.',
    descriptionRu: 'Спустя годы после гибели Максимуса Луций попадает в плен и вынужден выйти на арену Колизея, когда его дом захватывают тираны-императоры Рима.',
  },
  {
    id: 3, tmdbId: 569094, trailer: 'cqGjhVJWtEg', title: 'Spider-Man: Across the Spider-Verse', titleRu: 'Человек-паук: Паутина вселенных', genre: 'Animation • Sci-Fi',
    year: 2023, duration: 140, ageLimit: '6+', rating: 8.3, poster: tmdb('8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg'),
    director: 'Joaquim Dos Santos, Kemp Powers, Justin K. Thompson', cast: 'Shameik Moore, Hailee Steinfeld, Oscar Isaac, Brian Tyree Henry',
    description: 'Miles Morales is catapulted across the Multiverse, where he meets the Spider Society, a team of Spider-People protecting its very existence.',
    descriptionRu: 'Майлз попадает в штаб Паучьего сообщества, где знакомится с сотнями Людей-пауков из разных вселенных и узнаёт о правилах, которые хранят мультивселенную.',
  },
  {
    id: 4, tmdbId: 414906, trailer: 'mqqft2x_Aa4', title: 'The Batman', titleRu: 'Бэтмен', genre: 'Crime • Mystery',
    year: 2022, duration: 176, ageLimit: '16+', rating: 7.7, poster: tmdb('74xTEgt7R36Fpooo50r9T25onhq.jpg'),
    director: 'Matt Reeves', cast: 'Robert Pattinson, Zoë Kravitz, Jeffrey Wright, Colin Farrell',
    description: 'In his second year of fighting crime, Batman uncovers corruption in Gotham City that connects to his own family while facing the Riddler.',
    descriptionRu: 'На второй год борьбы с преступностью Бэтмен раскрывает коррупцию в Готэме, связанную с его семьёй, и сталкивается с серийным убийцей Загадочником.',
  },
  {
    id: 5, tmdbId: 872585, trailer: 'uYPbbksJxIg', title: 'Oppenheimer', titleRu: 'Оппенгеймер', genre: 'Drama • History',
    year: 2023, duration: 180, ageLimit: '18+', rating: 8.0, poster: tmdb('8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg'),
    director: 'Christopher Nolan', cast: 'Cillian Murphy, Emily Blunt, Matt Damon, Robert Downey Jr.',
    description: "The story of J. Robert Oppenheimer's role in the development of the atomic bomb during World War II.",
    descriptionRu: 'История физика Роберта Оппенгеймера, который во время Второй мировой войны руководил Манхэттенским проектом по созданию ядерного оружия.',
  },
  {
    id: 6, tmdbId: 157336, trailer: 'zSWdZVtXT7E', title: 'Interstellar', titleRu: 'Интерстеллар', genre: 'Sci-Fi • Drama',
    year: 2014, duration: 169, ageLimit: '12+', rating: 8.5, poster: tmdb('yQvGrMoipbRoddT0ZR8tPoR7NfX.jpg'),
    director: 'Christopher Nolan', cast: 'Matthew McConaughey, Anne Hathaway, Michael Caine, Jessica Chastain',
    description: 'A group of explorers use a newly discovered wormhole to surpass the limits of human space travel and find a new home for humanity.',
    descriptionRu: 'Когда Земле грозит продовольственный кризис, группа исследователей отправляется сквозь червоточину, чтобы найти планету, пригодную для жизни людей.',
  },
  {
    id: 7, tmdbId: 83533, trailer: 'nb_fFj_0rq8', title: 'Avatar: Fire and Ash', titleRu: 'Аватар: Пламя и пепел', genre: 'Sci-Fi • Fantasy',
    year: 2025, duration: 198, ageLimit: '12+', rating: 7.6, poster: tmdb('bRBeSHfGHwkEpImlhxPmOcUsaeg.jpg'),
    director: 'James Cameron', cast: 'Sam Worthington, Zoe Saldaña, Sigourney Weaver, Stephen Lang',
    description: "After the war against the RDA and the loss of their eldest son, Jake Sully and Neytiri face a new threat on Pandora: the Ash People led by Varang.",
    descriptionRu: 'Джейк Салли и Нейтири переживают гибель сына. Теперь их семье предстоит столкнуться с враждебным племенем На’ви во главе с Варанг.',
  },
  {
    id: 8, tmdbId: 1084242, trailer: 'T6ZBJvaN4bk', title: 'Zootopia 2', titleRu: 'Зверополис 2', genre: 'Animation • Comedy',
    year: 2025, duration: 108, ageLimit: '6+', rating: 7.7, poster: tmdb('oJ7g2CifqpStmoYQyaLQgEU32qO.jpg'),
    director: 'Jared Bush, Byron Howard', cast: 'Ginnifer Goodwin, Jason Bateman, Ke Huy Quan, Fortune Feimster',
    description: "Rookie cops Judy Hopps and Nick Wilde follow the twisting trail of a mystery when Gary De'Snake arrives and turns the city upside down.",
    descriptionRu: 'Джуди и Ник теперь полноценная команда. Но в городе появляется загадочный преступник-рептилия, и героям приходится раскрыть самое запутанное дело.',
  },
  {
    id: 9, tmdbId: 967941, trailer: 'vt98AlBDI9Y', title: 'Wicked: For Good', titleRu: 'Злая: Часть 2', genre: 'Fantasy • Musical',
    year: 2025, duration: 137, ageLimit: '12+', rating: 6.6, poster: tmdb('si9tolnefLSUKaqQEGz1bWArOaL.jpg'),
    director: 'Jon M. Chu', cast: 'Cynthia Erivo, Ariana Grande, Jeff Goldblum, Michelle Yeoh',
    description: 'As an angry mob rises against the Wicked Witch, Glinda and Elphaba must unite one last time to change the fate of Oz forever.',
    descriptionRu: 'Эльфаба в изгнании продолжает бороться за правду о Волшебнике, а Глинда становится символом добра. Им предстоит объединиться в последний раз.',
  },
  {
    id: 10, tmdbId: 438631, trailer: '2zoe0RlNEak', title: 'Dune', titleRu: 'Дюна', genre: 'Sci-Fi • Adventure',
    year: 2021, duration: 155, ageLimit: '12+', rating: 7.8, poster: tmdb('d5NXSklXo0qyIYkgV94XAgMIckC.jpg'),
    director: 'Denis Villeneuve', cast: 'Timothée Chalamet, Rebecca Ferguson, Oscar Isaac, Josh Brolin',
    description: 'Paul Atreides, a gifted young man, must travel to the most dangerous planet in the universe to ensure the future of his family and his people.',
    descriptionRu: 'Наследник знаменитого дома Атрейдесов Пол отправляется вместе с семьёй на самую опасную планету во Вселенной — Арракис.',
  },
  {
    id: 11, tmdbId: 76600, trailer: 'XNXrOZq-Yn4', title: 'Avatar: The Way of Water', titleRu: 'Аватар: Путь воды', genre: 'Sci-Fi • Adventure',
    year: 2022, duration: 192, ageLimit: '12+', rating: 7.6, poster: tmdb('t6HIqrRAclMCA60NsSmeqe9RmNV.jpg'),
    director: 'James Cameron', cast: 'Sam Worthington, Zoe Saldaña, Sigourney Weaver, Stephen Lang',
    description: "Jake Sully and his family leave the forest when the RDA returns and seek refuge with the Metkayina, a clan of Pandora's ocean people.",
    descriptionRu: 'Когда на Пандору возвращаются люди, Джейк Салли и его семья покидают лес и ищут убежище у морского клана Меткайина.',
  },
  {
    id: 12, tmdbId: 533535, trailer: '73_1biulkYk', title: 'Deadpool & Wolverine', titleRu: 'Дэдпул и Росомаха', genre: 'Action • Comedy',
    year: 2024, duration: 128, ageLimit: '18+', rating: 7.6, poster: tmdb('8cdWjvZQUExUUTzyp4t6EDMubfO.jpg'),
    director: 'Shawn Levy', cast: 'Ryan Reynolds, Hugh Jackman, Emma Corrin, Morena Baccarin',
    description: 'Deadpool teams up with a reluctant Wolverine from another universe to stop the Time Variance Authority from destroying his own world.',
    descriptionRu: 'Дэдпул объединяется с неохотно согласившимся Росомахой из другой вселенной, чтобы помешать Управлению временными изменениями уничтожить его мир.',
  },
  {
    id: 13, tmdbId: 1022789, trailer: 'LEjhY15eCx0', title: 'Inside Out 2', titleRu: 'Головоломка 2', genre: 'Animation • Family',
    year: 2024, duration: 96, ageLimit: '0+', rating: 7.6, poster: tmdb('vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg'),
    director: 'Kelsey Mann', cast: 'Amy Poehler, Maya Hawke, Kensington Tallman, Liza Lapira',
    description: 'Teenager Riley starts high school, and new emotions led by Anxiety move into headquarters and clash with Joy and the others.',
    descriptionRu: 'Райли становится подростком, и в её голове появляются новые эмоции во главе с Тревожностью, которые спорят с Радостью и остальными.',
  },
  {
    id: 14, tmdbId: 1241982, trailer: 'hDZ7y8RP5HE', title: 'Moana 2', titleRu: 'Моана 2', genre: 'Animation • Adventure',
    year: 2024, duration: 100, ageLimit: '6+', rating: 7.0, poster: tmdb('aLVkiINlIeCkcZIzb7XHzPYgO6L.jpg'),
    director: 'David Derrick Jr., Jason Hand, Dana Ledoux Miller', cast: "Auliʻi Cravalho, Dwayne Johnson, Rachel House, Temuera Morrison",
    description: "Moana sets sail with Maui and a new crew to find the lost island of Motufetu, break its curse and reconnect the people of the ocean.",
    descriptionRu: 'Моана вместе с Мауи и новой командой отправляется к затерянному острову Мотуфету, чтобы снять проклятие и вновь соединить народы океана.',
  },
  {
    id: 15, tmdbId: 402431, trailer: '6COmYeLsz4c', title: 'Wicked', titleRu: 'Злая', genre: 'Musical • Fantasy',
    year: 2024, duration: 160, ageLimit: '6+', rating: 7.2, poster: tmdb('xDGbZ0JJ3mYaGKy4Nzd9Kph6M9L.jpg'),
    director: 'Jon M. Chu', cast: 'Cynthia Erivo, Ariana Grande, Jonathan Bailey, Michelle Yeoh',
    description: 'Elphaba, a misunderstood young woman with green skin, and Glinda, a popular girl, become unlikely friends at Shiz University in the Land of Oz.',
    descriptionRu: 'Зеленокожая Эльфаба и популярная Глинда неожиданно становятся подругами в университете Шиз в Стране Оз.',
  },
  {
    id: 16, tmdbId: 1061474, trailer: '9rA4Xa9A248', title: 'Superman', titleRu: 'Супермен', genre: 'Action • Sci-Fi',
    year: 2025, duration: 129, ageLimit: '12+', rating: 7.5, poster: tmdb('ombsmhYUqR4qqOLOxAyr5V8hbyv.jpg'),
    director: 'James Gunn', cast: 'David Corenswet, Rachel Brosnahan, Nicholas Hoult, Edi Gathegi',
    description: "After a fight staged by billionaire Lex Luthor goes wrong, Superman has to win back the public's trust with help from his friends.",
    descriptionRu: 'После того как конфликт, подстроенный миллиардером Лексом Лютором, оборачивается против него, Супермен должен вернуть доверие людей.',
  },
  {
    id: 17, tmdbId: 575265, trailer: 'wq31kYa6Ak8', title: 'Mission: Impossible – The Final Reckoning', titleRu: 'Миссия невыполнима: Финальная расплата', genre: 'Action • Thriller',
    year: 2025, duration: 170, ageLimit: '16+', rating: 7.2, poster: tmdb('z53D72EAOxGRqdr7KXXWp9dJiDe.jpg'),
    director: 'Christopher McQuarrie', cast: 'Tom Cruise, Hayley Atwell, Ving Rhames, Simon Pegg',
    description: 'Ethan Hunt and the IMF team race to stop the Entity, a rogue AI taking control of the world\'s nuclear systems.',
    descriptionRu: 'Итан Хант и команда МВФ пытаются остановить Сущность — искусственный интеллект, захватывающий ядерные системы мира.',
  },
];
const halls = [
  { id: 1, name: 'IMAX Theater', rows: 12, seatsPerRow: 22, status: 'luxury', features: '4K Laser Projection • Dolby Atmos • Recliners' },
  { id: 2, name: 'Main Screen', rows: 10, seatsPerRow: 18, status: 'normal', features: 'Digital Laser • 7.1 Surround' },
  { id: 3, name: 'VIP Lounge', rows: 6, seatsPerRow: 14, status: 'luxury', features: 'Ultra Recline • Dine-In • Dolby Atmos' },
  { id: 4, name: 'Screen 4', rows: 10, seatsPerRow: 16, status: 'normal', features: 'Standard Projection • Stereo' },
  { id: 5, name: 'Dolby Cinema', rows: 12, seatsPerRow: 20, status: 'luxury', features: 'Dolby Vision • Dolby Atmos • Premium Seats' },
  { id: 6, name: 'Sound Refurbishment', rows: 8, seatsPerRow: 15, status: 'wip', features: 'Booking closed • Sound system upgrade' },
];

const hallFormat = { 1: 'IMAX 2D', 2: '2D', 3: '2D', 4: '3D', 5: 'Dolby 2D', 6: '2D' };

// time in Dushanbe (UTC+5)
function at(daysFromToday, hour, minute) {
  const d = new Date(Date.now() + 5 * 3600 * 1000);
  d.setUTCDate(d.getUTCDate() + daysFromToday);
  d.setUTCHours(hour - 5, minute, 0, 0);
  return d.toISOString();
}

// small deterministic random, so every reset gives the same data
function random(seed) {
  let x = seed;
  return () => {
    x = (x * 16807) % 2147483647;
    return x / 2147483647;
  };
}

export function seedData() {
  const rnd = random(42);
  const slots = [[10, 30], [12, 0], [13, 15], [14, 45], [16, 15], [18, 0], [19, 30], [20, 45], [21, 15], [22, 30], [23, 15]];
  const sessions = [];
  let id = 1;

  for (let day = 0; day < 5; day++) {
    for (const movie of movies) {
      // each movie plays in 2 halls per day, 2 times in each
      const firstHall = ((movie.id + day) % 6) + 1;
      for (const hallId of [firstHall, (firstHall % 6) + 1]) {
        const start = Math.floor(rnd() * 4);
        for (let k = 0; k < 2; k++) {
          const [hour, minute] = slots[(start + k * 5 + movie.id + hallId) % slots.length];
          sessions.push({
            id: id++,
            movieId: movie.id,
            hallId,
            startsAt: at(day, hour, minute),
            price: 50,
            format: hallFormat[hallId],
            subtitles: (movie.id + hallId + k) % 4 === 0,
          });
        }
      }
    }
  }

  // other people's bookings, so halls are not empty
  const bookings = [];
  let bookingId = 1;
  for (const s of sessions) {
    const hall = halls.find((h) => h.id === s.hallId);
    if (hall.status === 'wip') continue;
    const fill = rnd() * 0.6;
    const seats = [];
    for (let r = 1; r <= hall.rows; r++) {
      for (let n = 1; n <= hall.seatsPerRow; n++) {
        if (rnd() < fill) seats.push(`${r}-${n}`);
      }
    }
    if (seats.length) {
      const total = seats.reduce((sum, seat) => {
        const row = Number(seat.split('-')[0]);
        const vip = hall.status === 'luxury' || (hall.rows >= 6 && row > hall.rows - 2);
        return sum + (vip ? Math.round(s.price * 1.5) : s.price);
      }, 0);
      bookings.push({ id: bookingId++, sessionId: s.id, userId: 3, seats, total, status: 'active', createdAt: new Date().toISOString() });
    }
  }

  const users = [
    { id: 1, name: 'Admin', email: 'admin@cinema.tj', phone: '+992900000001', role: 'admin', password: hashPassword('admin123') },
    { id: 2, name: 'User', email: 'user@cinema.tj', phone: '+992900000002', role: 'user', password: hashPassword('user123') },
    { id: 3, name: 'Box Office', email: 'boxoffice@cinema.tj', phone: '', role: 'user', password: hashPassword('boxoffice123') },
  ];

  return { users, tokens: [], movies, halls, sessions, bookings };
}
