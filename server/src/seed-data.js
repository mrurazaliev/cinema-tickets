import { hashPassword } from './auth.js';

// time in Dushanbe (UTC+5)
function at(daysFromToday, hour, minute = 0) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysFromToday);
  d.setUTCHours(hour - 5, minute, 0, 0);
  return d.toISOString();
}

export function seedData() {
  const movies = [
    { id: 1, title: 'Северный ветер', genre: 'Драма', year: 2026, duration: 118, ageLimit: '12+', rating: 7.8, poster: '', description: 'Смотритель маяка находит в шторм лодку с девочкой, которая не помнит, кто она.' },
    { id: 2, title: 'Код Памира', genre: 'Боевик', year: 2026, duration: 126, ageLimit: '16+', rating: 7.1, poster: '', description: 'Инженер из Душанбе случайно получает доступ к системе, за которой охотятся все.' },
    { id: 3, title: 'Кот на Луне', genre: 'Мультфильм', year: 2025, duration: 92, ageLimit: '0+', rating: 8.2, poster: '', description: 'Любопытный кот улетает на Луну в коробке от телевизора.' },
    { id: 4, title: 'Последний трамвай', genre: 'Триллер', year: 2026, duration: 104, ageLimit: '18+', rating: 6.9, poster: '', description: 'Пятеро пассажиров ночного трамвая понимают, что он не останавливается.' },
    { id: 5, title: 'Свадьба в горах', genre: 'Комедия', year: 2025, duration: 99, ageLimit: '12+', rating: 7.4, poster: '', description: 'Два семейства пытаются устроить одну свадьбу и не поссориться.' },
    { id: 6, title: 'Звёздный маршрут', genre: 'Фантастика', year: 2026, duration: 141, ageLimit: '12+', rating: 8.0, poster: '', description: 'Экипаж грузового корабля получает сигнал из давно забытой колонии.' },
  ];

  const halls = [
    { id: 1, name: 'Зал 1', rows: 8, seatsPerRow: 12, status: 'normal' },
    { id: 2, name: 'VIP зал', rows: 5, seatsPerRow: 8, status: 'luxury' },
    { id: 3, name: 'Зал 3', rows: 10, seatsPerRow: 14, status: 'wip' },
  ];

  const times = [[19, 0], [21, 30], [23, 0], [22, 15]];
  const laterTimes = [[11, 0], [14, 30], [18, 0], [21, 15]];
  const sessions = [];
  let id = 1;
  for (let day = 0; day < 3; day++) {
    movies.forEach((movie, i) => {
      const list = day === 0 ? times : laterTimes;
      const [hour, minute] = list[(i + day) % list.length];
      const hallId = (i % 3) + 1;
      sessions.push({ id: id++, movieId: movie.id, hallId, startsAt: at(day, hour, minute), price: 40 });
    });
  }

  const users = [
    { id: 1, name: 'Admin', email: 'admin@cinema.tj', role: 'admin', password: hashPassword('admin123') },
    { id: 2, name: 'User', email: 'user@cinema.tj', role: 'user', password: hashPassword('user123') },
  ];

  return { users, tokens: [], movies, halls, sessions, bookings: [] };
}
