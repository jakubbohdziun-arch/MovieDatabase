import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

const genres = [
  'Akcja','Przygoda','Animacja','Komedia','Kryminał','Dokument','Dramat','Familijny','Fantasy','Historia',
  'Horror','Muzyka','Tajemnica','Romans','Sci-Fi','Thriller','Film TV','Wojenny','Western'
]

const movies = [
  { tmdbId: 27205, imdbId: 'tt1375666', title: 'Incepcja', originalTitle: 'Inception', overview: 'Złodziej kradnący sekrety z podświadomości dostaje szansę na odkupienie.', releaseDate: '2010-07-15', releaseYear: 2010, runtimeMinutes: 148, tmdbRating: 8.4, posterPath: 'https://image.tmdb.org/t/p/w500/ljsZTbVsrQSqZgWeep2B1QiDKuh.jpg', genres: ['Akcja','Sci-Fi','Thriller'], director: 'Christopher Nolan', cast: ['Leonardo DiCaprio','Joseph Gordon-Levitt','Elliot Page'] },
  { tmdbId: 157336, imdbId: 'tt0816692', title: 'Interstellar', originalTitle: 'Interstellar', overview: 'Grupa odkrywców podróżuje przez tunel czasoprzestrzenny w poszukiwaniu nowego domu dla ludzkości.', releaseDate: '2014-11-05', releaseYear: 2014, runtimeMinutes: 169, tmdbRating: 8.4, posterPath: 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg', genres: ['Przygoda','Dramat','Sci-Fi'], director: 'Christopher Nolan', cast: ['Matthew McConaughey','Anne Hathaway','Jessica Chastain'] },
  { tmdbId: 603, imdbId: 'tt0133093', title: 'Matrix', originalTitle: 'The Matrix', overview: 'Haker odkrywa prawdziwą naturę rzeczywistości i swoją rolę w wojnie o jej wyzwolenie.', releaseDate: '1999-03-30', releaseYear: 1999, runtimeMinutes: 136, tmdbRating: 8.2, posterPath: 'https://image.tmdb.org/t/p/w500/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg', genres: ['Akcja','Sci-Fi'], director: 'Lana Wachowski', cast: ['Keanu Reeves','Laurence Fishburne','Carrie-Anne Moss'] },
  { tmdbId: 155, imdbId: 'tt0468569', title: 'Mroczny Rycerz', originalTitle: 'The Dark Knight', overview: 'Batman stawia czoła Jokerowi, który sieje chaos w Gotham.', releaseDate: '2008-07-16', releaseYear: 2008, runtimeMinutes: 152, tmdbRating: 8.5, posterPath: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg', genres: ['Akcja','Kryminał','Dramat'], director: 'Christopher Nolan', cast: ['Christian Bale','Heath Ledger','Aaron Eckhart'] },
  { tmdbId: 238, imdbId: 'tt0068646', title: 'Ojciec chrzestny', originalTitle: 'The Godfather', overview: 'Starzejący się patriarcha mafijnej rodziny przekazuje władzę niechętnemu synowi.', releaseDate: '1972-03-14', releaseYear: 1972, runtimeMinutes: 175, tmdbRating: 8.7, posterPath: 'https://image.tmdb.org/t/p/w500/3bhkrj58Vtu7enYsRolD1fZdja1.jpg', genres: ['Dramat','Kryminał'], director: 'Francis Ford Coppola', cast: ['Marlon Brando','Al Pacino','James Caan'] },
  { tmdbId: 278, imdbId: 'tt0111161', title: 'Skazani na Shawshank', originalTitle: 'The Shawshank Redemption', overview: 'Niesłusznie skazany bankier zaprzyjaźnia się z więźniem i odnajduje nadzieję.', releaseDate: '1994-09-23', releaseYear: 1994, runtimeMinutes: 142, tmdbRating: 8.7, posterPath: 'https://image.tmdb.org/t/p/w500/9cqNxx0GxF0bflZmeSMuL5tnGzr.jpg', genres: ['Dramat','Kryminał'], director: 'Frank Darabont', cast: ['Tim Robbins','Morgan Freeman','Bob Gunton'] },
  { tmdbId: 680, imdbId: 'tt0110912', title: 'Pulp Fiction', originalTitle: 'Pulp Fiction', overview: 'Przeplatające się historie przestępców z Los Angeles.', releaseDate: '1994-09-10', releaseYear: 1994, runtimeMinutes: 154, tmdbRating: 8.5, posterPath: 'https://image.tmdb.org/t/p/w500/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg', genres: ['Kryminał','Dramat'], director: 'Quentin Tarantino', cast: ['John Travolta','Samuel L. Jackson','Uma Thurman'] },
  { tmdbId: 13, imdbId: 'tt0109830', title: 'Forrest Gump', originalTitle: 'Forrest Gump', overview: 'Historia życia prostodusznego mężczyzny, który mimowolnie wpływa na ważne wydarzenia.', releaseDate: '1994-06-23', releaseYear: 1994, runtimeMinutes: 142, tmdbRating: 8.5, posterPath: 'https://image.tmdb.org/t/p/w500/saHP97rTPS5eLmrLQEcANmKrsFl.jpg', genres: ['Dramat','Romans','Komedia'], director: 'Robert Zemeckis', cast: ['Tom Hanks','Robin Wright','Gary Sinise'] },
  { tmdbId: 550, imdbId: 'tt0137523', title: 'Podziemny krąg', originalTitle: 'Fight Club', overview: 'Pracownik biurowy zakłada tajny klub walki, który wymyka się spod kontroli.', releaseDate: '1999-10-15', releaseYear: 1999, runtimeMinutes: 139, tmdbRating: 8.4, posterPath: 'https://image.tmdb.org/t/p/w500/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg', genres: ['Dramat','Thriller'], director: 'David Fincher', cast: ['Brad Pitt','Edward Norton','Helena Bonham Carter'] },
  { tmdbId: 424, imdbId: 'tt0108052', title: 'Lista Schindlera', originalTitle: "Schindler's List", overview: 'Przedsiębiorca ratuje żydowskich pracowników podczas Holokaustu.', releaseDate: '1993-12-15', releaseYear: 1993, runtimeMinutes: 195, tmdbRating: 8.6, posterPath: 'https://image.tmdb.org/t/p/w500/sF1U4EUQS8YHUYjNl3pMGNIQyr0.jpg', genres: ['Dramat','Historia','Wojenny'], director: 'Steven Spielberg', cast: ['Liam Neeson','Ralph Fiennes','Ben Kingsley'] },
  { tmdbId: 299536, imdbId: 'tt4154756', title: 'Avengers: Wojna bez granic', originalTitle: 'Avengers: Infinity War', overview: 'Avengers mierzą się z Thanosem, który chce zebrać Kamienie Nieskończoności.', releaseDate: '2018-04-25', releaseYear: 2018, runtimeMinutes: 149, tmdbRating: 8.2, posterPath: 'https://image.tmdb.org/t/p/w500/7WsyChQLEftFiDOVTGkv3hFpyyt.jpg', genres: ['Akcja','Przygoda','Sci-Fi'], director: 'Anthony Russo', cast: ['Robert Downey Jr.','Chris Hemsworth','Mark Ruffalo'] },
  { tmdbId: 24428, imdbId: 'tt0848228', title: 'Avengers', originalTitle: 'The Avengers', overview: 'Najpotężniejsi bohaterowie Ziemi łączą siły, by powstrzymać Lokiego.', releaseDate: '2012-04-25', releaseYear: 2012, runtimeMinutes: 143, tmdbRating: 7.7, posterPath: 'https://image.tmdb.org/t/p/w500/RYMX2wcKCBAr24UyPD7xwmjaTn.jpg', genres: ['Akcja','Sci-Fi','Przygoda'], director: 'Joss Whedon', cast: ['Robert Downey Jr.','Chris Evans','Scarlett Johansson'] },
  { tmdbId: 603692, imdbId: 'tt10366206', title: 'John Wick 4', originalTitle: 'John Wick: Chapter 4', overview: 'John Wick odkrywa drogę do pokonania Najwyższej Rady.', releaseDate: '2023-03-22', releaseYear: 2023, runtimeMinutes: 170, tmdbRating: 7.7, posterPath: 'https://image.tmdb.org/t/p/w500/vZloFAK7NmvMGKE7VkF5UHaz0I.jpg', genres: ['Akcja','Kryminał','Thriller'], director: 'Chad Stahelski', cast: ['Keanu Reeves','Donnie Yen','Bill Skarsgård'] },
  { tmdbId: 438631, imdbId: 'tt1160419', title: 'Diuna', originalTitle: 'Dune', overview: 'Młody Paul Atryda musi udać się na najniebezpieczniejszą planetę we wszechświecie.', releaseDate: '2021-09-15', releaseYear: 2021, runtimeMinutes: 155, tmdbRating: 7.8, posterPath: 'https://image.tmdb.org/t/p/w500/d5NXSklXo0qyIYkgV94XAgMIckC.jpg', genres: ['Sci-Fi','Przygoda'], director: 'Denis Villeneuve', cast: ['Timothée Chalamet','Rebecca Ferguson','Oscar Isaac'] },
  { tmdbId: 693134, imdbId: 'tt15239678', title: 'Diuna: Część druga', originalTitle: 'Dune: Part Two', overview: 'Paul Atryda jednoczy siły z Fremenami, by pomścić swój ród.', releaseDate: '2024-02-27', releaseYear: 2024, runtimeMinutes: 167, tmdbRating: 8.3, posterPath: 'https://image.tmdb.org/t/p/w500/czembW0Rk1Ke7lCJGahbOhdCuhV.jpg', genres: ['Sci-Fi','Przygoda'], director: 'Denis Villeneuve', cast: ['Timothée Chalamet','Zendaya','Rebecca Ferguson'] },
  { tmdbId: 475557, imdbId: 'tt7286456', title: 'Joker', originalTitle: 'Joker', overview: 'Historia upadku komika, który staje się zbrodniarzem w Gotham.', releaseDate: '2019-10-01', releaseYear: 2019, runtimeMinutes: 122, tmdbRating: 8.1, posterPath: 'https://image.tmdb.org/t/p/w500/udDclJoHjfjb8Ekgsd4FDteOkCU.jpg', genres: ['Kryminał','Dramat','Thriller'], director: 'Todd Phillips', cast: ['Joaquin Phoenix','Robert De Niro','Zazie Beetz'] },
  { tmdbId: 497, imdbId: 'tt0120689', title: 'Zielona mila', originalTitle: 'The Green Mile', overview: 'Strażnik więzienny poznaje skazańca o niezwykłych zdolnościach.', releaseDate: '1999-12-10', releaseYear: 1999, runtimeMinutes: 189, tmdbRating: 8.5, posterPath: 'https://image.tmdb.org/t/p/w500/8VG8fDNiy50H4FedGwdSVUPoaJe.jpg', genres: ['Dramat','Fantasy','Kryminał'], director: 'Frank Darabont', cast: ['Tom Hanks','Michael Clarke Duncan','David Morse'] },
  { tmdbId: 240, imdbId: 'tt0071562', title: 'Ojciec chrzestny II', originalTitle: 'The Godfather Part II', overview: 'Dalsze losy rodziny Corleone i dojście Michaela do władzy.', releaseDate: '1974-12-20', releaseYear: 1974, runtimeMinutes: 202, tmdbRating: 8.6, posterPath: 'https://image.tmdb.org/t/p/w500/hek3koDUyRQk7FIhPXsa6mT2Zc3.jpg', genres: ['Dramat','Kryminał'], director: 'Francis Ford Coppola', cast: ['Al Pacino','Robert De Niro','Robert Duvall'] },
  { tmdbId: 569094, imdbId: 'tt9362722', title: 'Spider-Man: Across the Spider-Verse', originalTitle: 'Spider-Man: Across the Spider-Verse', overview: 'Miles Morales wyrusza w podróż przez multiwersum.', releaseDate: '2023-05-31', releaseYear: 2023, runtimeMinutes: 140, tmdbRating: 8.4, posterPath: 'https://image.tmdb.org/t/p/w500/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg', genres: ['Animacja','Akcja','Przygoda'], director: 'Joaquim Dos Santos', cast: ['Shameik Moore','Hailee Steinfeld','Oscar Isaac'] },
  { tmdbId: 272, imdbId: 'tt0372784', title: 'Batman: Początek', originalTitle: 'Batman Begins', overview: 'Bruce Wayne staje się Batmanem, by chronić Gotham.', releaseDate: '2005-06-10', releaseYear: 2005, runtimeMinutes: 140, tmdbRating: 7.7, posterPath: 'https://image.tmdb.org/t/p/w500/4MpN4kIEqUjW8OPtOQJXlTdHiJV.jpg', genres: ['Akcja','Kryminał','Dramat'], director: 'Christopher Nolan', cast: ['Christian Bale','Michael Caine','Liam Neeson'] }
]

async function main() {
  // genres
  for (const name of genres) {
    await prisma.genre.upsert({ where: { name }, update: {}, create: { name } })
  }

  // users
  const passwordHash = await bcrypt.hash('Haslo123!', 10)
  const admin = await prisma.user.upsert({ where: { email: 'admin@moviedb.local' }, update: {}, create: { username: 'admin', email: 'admin@moviedb.local', passwordHash, displayName: 'Administrator', role: 'admin' } })
  const member = await prisma.user.upsert({ where: { email: 'user@moviedb.local' }, update: {}, create: { username: 'user', email: 'user@moviedb.local', passwordHash, displayName: 'Użytkownik Demo', role: 'member' } })

  for (const m of movies) {
    const movie = await prisma.movie.upsert({
      where: { tmdbId: m.tmdbId },
      update: { title: m.title, originalTitle: m.originalTitle, overview: m.overview, releaseDate: m.releaseDate, releaseYear: m.releaseYear, runtimeMinutes: m.runtimeMinutes, tmdbRating: m.tmdbRating, posterPath: m.posterPath, imdbId: m.imdbId },
      create: { tmdbId: m.tmdbId, imdbId: m.imdbId, title: m.title, originalTitle: m.originalTitle, overview: m.overview, releaseDate: m.releaseDate, releaseYear: m.releaseYear, runtimeMinutes: m.runtimeMinutes, tmdbRating: m.tmdbRating, posterPath: m.posterPath, status: 'Released' }
    })

    for (const gName of m.genres) {
      const g = await prisma.genre.upsert({ where: { name: gName }, update: {}, create: { name: gName } })
      await prisma.movieGenre.upsert({ where: { movieId_genreId: { movieId: movie.id, genreId: g.id } }, update: {}, create: { movieId: movie.id, genreId: g.id } })
    }

    const director = await prisma.person.upsert({ where: { tmdbId: 100000 + movie.id }, update: { name: m.director }, create: { tmdbId: 100000 + movie.id, name: m.director } })
    await prisma.movieCrew.upsert({
      where: { movieId_personId_department_job: { movieId: movie.id, personId: director.id, department: 'Directing', job: 'Director' } },
      update: {},
      create: { movieId: movie.id, personId: director.id, department: 'Directing', job: 'Director' }
    })

    for (let i = 0; i < m.cast.length; i++) {
      const name = m.cast[i]
      // synthetic tmdbId for seed persons
      const person = await prisma.person.upsert({ where: { tmdbId: 200000 + movie.id * 10 + i }, update: { name }, create: { tmdbId: 200000 + movie.id * 10 + i, name } })
      await prisma.movieCast.upsert({ where: { movieId_personId: { movieId: movie.id, personId: person.id } }, update: { characterName: null, castOrder: i }, create: { movieId: movie.id, personId: person.id, characterName: null, castOrder: i } })
    }

    await prisma.movieStats.upsert({ where: { movieId: movie.id }, update: { refreshedAt: new Date() }, create: { movieId: movie.id, refreshedAt: new Date() } })
  }

  // sample user activity
  const inception = await prisma.movie.findFirst({ where: { title: 'Incepcja' } })
  const matrix = await prisma.movie.findFirst({ where: { title: 'Matrix' } })
  if (inception) {
    await prisma.userMovieList.upsert({ where: { userId_movieId: { userId: member.id, movieId: inception.id } }, update: { status: 'watched', isFavorite: true }, create: { userId: member.id, movieId: inception.id, status: 'watched', isFavorite: true } })
    await prisma.rating.upsert({ where: { userId_movieId: { userId: member.id, movieId: inception.id } }, update: { score: 9 }, create: { userId: member.id, movieId: inception.id, score: 9 } })
  }
  if (matrix) {
    await prisma.userMovieList.upsert({ where: { userId_movieId: { userId: member.id, movieId: matrix.id } }, update: { status: 'want_to_watch', isFavorite: false }, create: { userId: member.id, movieId: matrix.id, status: 'want_to_watch', isFavorite: false } })
    await prisma.rating.upsert({ where: { userId_movieId: { userId: member.id, movieId: matrix.id } }, update: { score: 8 }, create: { userId: member.id, movieId: matrix.id, score: 8 } })
  }

  // refresh stats for demo
  const all = await prisma.movie.findMany({ select: { id: true } })
  for (const m of all) {
    const agg = await prisma.rating.aggregate({ where: { movieId: m.id }, _avg: { score: true }, _count: { score: true } })
    const watchlistCount = await prisma.userMovieList.count({ where: { movieId: m.id } })
    await prisma.movieStats.upsert({ where: { movieId: m.id }, update: { ratingCount: agg._count.score, voteAverage: agg._avg.score ?? 0, watchlistCount, refreshedAt: new Date() }, create: { movieId: m.id, ratingCount: agg._count.score, voteAverage: agg._avg.score ?? 0, watchlistCount, refreshedAt: new Date() } })
  }

  console.log('Seed zakończony. Konta demo: admin@moviedb.local / Haslo123!, user@moviedb.local / Haslo123!')
}

main().catch((e) => { console.error(e); process.exit(1) }).finally(async () => { await prisma.$disconnect() })
