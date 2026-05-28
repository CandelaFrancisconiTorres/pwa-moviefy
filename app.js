const app = document.getElementById("cards-container");
const movieInput = document.getElementById("movieInput");
const buscarBtn = document.getElementById("buscarBtn");
const abrirBtn = document.getElementById("abrirFavoritos");
const cerrarBtn = document.getElementById("cerrarFavoritos");
const panel = document.getElementById("favoritosPanel");
const overlay = document.getElementById("overlay");
const favoritosContainer = document.getElementById("favoritosContainer");
const filtroBtn = document.getElementById("filtroBtn");
const dropdownFiltro = document.getElementById("dropdownFiltro");


/* CAROUSEL */
const accionContainer = document.getElementById("accionContainer");
const comediaContainer = document.getElementById("comediaContainer");
const dramaContainer = document.getElementById("dramaContainer");
const carouselState = {
    accion: 0,
    comedia: 0,
    drama: 0
};

/* API KEY 
const API_KEY = "f74e6d12";*/
const API_KEY = "89095129";

/* LOCAL STORAGE */
const STORAGE_KEY = "favoritos";

function loadFavoritos(){
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

function saveFavoritos(favoritos){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(favoritos));
}

let favoritos = loadFavoritos();

/* verifica si se encuentra en favoritos */
function esFavorito(id){
    for(let indice = 0; indice < favoritos.length; indice++){
        if(favoritos[indice].id === id){
            return true;
        }
    }
    return false;
}



/* PAGINA */
function renderPeliculas(peliculas){
    app.innerHTML = "";
    
    
    peliculas.forEach(pelicula =>{
        app.innerHTML += `
                            <div class="card">
                                <img src="${pelicula.Poster !== "N/A" ? pelicula.Poster : "https://via.placeholder.com/300x450?text=Sin+imagen"}" alt="${pelicula.Title}">

                                <div class="card-body">
                                    <h5 class="card-title">${pelicula.Title}</h5>
                                    <p>${pelicula.Year}</p>

                                    <button 
                                        class="fav-icono ${esFavorito(pelicula.imdbID) ? 'activo' : ''}" 
                                        onclick="toggleFavoritos('${pelicula.imdbID}', '${pelicula.Title}', '${pelicula.Poster}')"
                                        data-id="${pelicula.imdbID}"
                                        >
                                        <img src="images/bookmark.png" alt="favoritos">
                                    </button>
                                </div>
                            </div>
                         `;                        
    })
    actualizarBotonesFavoritos();
}


function renderCarousel(peliculas, container){
    container.innerHTML = "";

    const duplicadas = [...peliculas, ...peliculas];

    duplicadas.forEach(movie => {
        const item = document.createElement("div");
        item.classList.add("carousel-item-custom");

        item.innerHTML = `
            <div class="carousel-card"
                onclick="toggleFavoritos('${movie.imdbID}', '${movie.Title}', '${movie.Poster}')">

                <img src="${movie.Poster !== "N/A" ? movie.Poster : "https://via.placeholder.com/300"}">
                <p>${movie.Title}</p>
                
            </div>
        `;
        container.appendChild(item);
    });
    actualizarBotonesFavoritos();
}
function moveCarousel(tipo, direction){
    const container = document.getElementById(tipo + "Container");
    const items = container.querySelectorAll(".carousel-item-custom");

    if(!items.length) return;

    const itemWidth = items[0].getBoundingClientRect().width;
    const gap = 15;
    const step = itemWidth + gap;

    if(carouselState[tipo] === undefined){
        carouselState[tipo] = 0;
    }

    
    const totalOriginal = items.length /2;
    const maxMove = step * totalOriginal;

    carouselState[tipo] += direction * step;
    
    if(carouselState[tipo] >= maxMove){
        carouselState[tipo] = 0;
    }

    if(carouselState[tipo] < 0){
        carouselState[tipo] = maxMove + step;
    }

    container.style.transform = `translateX(${-carouselState[tipo]}px)`;
}

/* Buscar PELICULAS */

let peliculasCartelera = [];
function buscarPeliculas(query){
    app.innerHTML = "<p>Cargando...</p>";

    fetch(`https://www.omdbapi.com/?apikey=${API_KEY}&s=${query}`)
        .then(res => {
            if(!res.ok) throw new Error ("Error en la búsqueda");
            return res.json();
        })
        .then(data => {
            if(data.Response === "False"){
                app.innerHTML = "<p>No se encontraron resultados.</p>";
                return;
            }
            peliculasCartelera = data.Search;
            renderPeliculas(peliculasCartelera);
        })
        .catch(() =>{
            app.innerHTML = "<p>Error al buscar películas</p>";
        });
}

filtroBtn.addEventListener("click", () => {
    dropdownFiltro.classList.toggle("activo");
});

function ordenarPeliculas(tipo){
    let pelicualsOrdenadas = [...peliculasCartelera];

    if(tipo === "az"){
        pelicualsOrdenadas.sort((a,b) => a.Title.localeCompare(b.Title));
    }
    if(tipo === "za"){
        pelicualsOrdenadas.sort((a,b) => b.Title.localeCompare(a.Title));
    }
    renderPeliculas(pelicualsOrdenadas);
}


buscarBtn.addEventListener("click", () => {
    const tituloPelicula = movieInput.value.toLowerCase().trim();
    /*console.log(tituloPelicula);*/

    if(!tituloPelicula){
        app.innerHTML = "<p>Escribi el nombre de una película.</p>";
        return;
    }

    buscarPeliculas(tituloPelicula);
});

    

/* Carousel Main */
function buscarPorCategoria(query, container, generoBuscado, limite = 6){
    container.innerHTML = "<p>Cargando...</p>";
    
    fetch(`https://www.omdbapi.com/?apikey=${API_KEY}&s=${query}`)
    .then(res => res.json())
    .then(data => {
        if(data.Response === "False"){
            container.innerHTML = "<p>No hay resultados</p>";
            return;
        }
        const resultados = data.Search;


        const promesas = resultados.map(p =>
            fetch(`https://www.omdbapi.com/?apikey=${API_KEY}&i=${p.imdbID}`)
            .then(res => res.json())
        );

        Promise.all(promesas).then(peliculasInfo => {
            const filtradas = [];

            for(let indice = 0; indice < peliculasInfo.length; indice++){
                const peli = peliculasInfo[indice];

                if(peli.Genre && peli.Genre.toLowerCase().includes(generoBuscado.toLowerCase())
                ){
                    filtradas.push(peli);
                }

                if(filtradas.length >= limite){
                    break;
                }
            }

            renderCarousel(filtradas, container);
        });
    })
    .catch(() => {
        container.innerHTML = "<p>Error al cargar categorías</p>";
    })
}
function initApp(){
    buscarPorCategoria("action", accionContainer, "Action", 6);
    buscarPorCategoria("comedy", comediaContainer, "Comedy", 6);
    buscarPorCategoria("crime", dramaContainer, "Drama", 6);

};
function initUI(){
    console.log("INIT APP ejecutandose");
    buscarPeliculas("movie");
    initApp();
    actualizarBotonesFavoritos();
}
document.addEventListener("DOMContentLoaded", initUI);

/* INTERACCION BOTONES FAVORITOS*/
function toggleFavoritos(id, title, poster){
    console.log("click favoritos", id);

    let nuevosFavoritos = [];
    let existe = false;

    for(let indice = 0; indice < favoritos.length; indice++){
        if(favoritos[indice].id === id){
            existe = true;
        }else{
            nuevosFavoritos.push(favoritos[indice]);
        }
    }

    if(!existe){
        nuevosFavoritos.push({id, title, poster});
    }
    
    favoritos = nuevosFavoritos;

    saveFavoritos(favoritos);

    renderFavoritos();
    actualizarBotonesFavoritos();
    
}
function actualizarBotonesFavoritos(){
    const botones = document.querySelectorAll(".fav-icono");

    for(let indice = 0; indice < botones.length; indice++){
        const id = botones[indice].getAttribute("data-id");

        if(esFavorito(id)){
            botones[indice].classList.add("activo");
        } else {
            botones[indice].classList.remove("activo");
        }
    }
}


/* panel favoritos */
abrirBtn.addEventListener("click", () => {
    panel.classList.add("activo");
    overlay.classList.remove("hidden");
    renderFavoritos();
});

cerrarBtn.addEventListener("click", cerrarPanel);
overlay.addEventListener("click", cerrarPanel);

function cerrarPanel(){
    panel.classList.remove("activo");
    overlay.classList.add("hidden");
}

function renderFavoritos(){
    favoritosContainer.innerHTML = "";

    if(favoritos.length === 0){
        favoritosContainer.innerHTML = "<p>Lista vacía</p>"
        return;
    }

    favoritos.forEach(pelicula => {
        favoritosContainer.innerHTML += `
            <div class="favoritos-item">
                <img src="${pelicula.poster}">
                <p>${pelicula.title}</p>

                <button onclick="eliminarFavorito('${pelicula.id}')">
                    <img src="images/delete.png" alt="eliminar">
                </button>
            </div>
        `;
    });
}

function eliminarFavorito(id){
    favoritos = favoritos.filter(p => p.id !== id);
    saveFavoritos(favoritos);
    renderFavoritos();
    actualizarBotonesFavoritos();
}

