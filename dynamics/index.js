// VARIBALES GLOBALES.
// Tiempo.
let minutos = 60; // Total de minutos y segundos que recorrerá el timer
let segundos = 0;
let mins = 0; // Variables que controlarán el paso del tiempo
let segs = 0;

// Timer.
const timer = document.querySelector(".fondoTimer");

// Intervals.
let intervalo;

// Audio.
const final = new Audio("./statics/media/finish.mp3");

// FUNCIONES.
// Función que grafica el timer.
function strTime( totalM, totalS, strMinutos=totalM, strSegundos=totalS  ) {

    let tiempo; // Variable que contendra el tiempo ya formateado.
    
    // Variables calculo grados.
    let tiempoGrafico = (totalM * 60) + totalS;
    let tiempoGrados = (strMinutos * 60) + strSegundos;

    // Variables de divs del progress circle.
    const progress = document.querySelectorAll('.progress');
    const progressHide =  document.querySelector('.progress-hide');
    
    // LOGICA DE EL PROGRESS CIRCLE ---------------------------------------
    tiempoGrados = (tiempoGrados / tiempoGrafico) * 360;
    tiempoGrados = 360-tiempoGrados; //Grados de acuerdo al tiempo.

    progress.forEach( element => {
        element.style.transform = `rotate(${ tiempoGrados }deg)`;
        if( tiempoGrados >= 180 ) {
            progress[0].style.transform = `rotate(180deg)`;
            progressHide.style.opacity = '0';
        } else {
            progressHide.style.opacity = '1';
        }
    });

    // LÓGICA DEL FORMATO DEL TIEMPO ---------------------------------------
    if ( strMinutos < 10 && strSegundos < 10 ) 
        tiempo = `0${strMinutos}:0${strSegundos}`;
    else if( strMinutos < 10 && strSegundos > 9 )
        tiempo = `0${strMinutos}:${strSegundos}`;
    else if( strMinutos > 9 && strSegundos < 10 )
        tiempo = `${strMinutos}:0${strSegundos}`;
    else 
        tiempo = `${strMinutos}:${strSegundos}`;

    timer.innerText = tiempo;

}

// Función que permite cronometrar el tiempo.
function tiempoStopwatch() {
    if(mins === minutos - 1 && segs === mins - 1 ) {

        clearInterval( intervalo ); // Limpiando el intervalo.

        timer.classList.add("timerEnd"); // Animación de cuando el timer llegó a 0.
        
        // Cambiando el icono del boton a Play.
        start.children[0].classList.remove("fa-pause-circle"); 
        start.children[0].classList.add("fa-play-circle");
        
        final.play(); // Sonido final.
        
        // Se elimina la clase de la animación
        final.addEventListener("ended", ()=>{
            timer.classList.remove("timerEnd")
        });
        
        // Reiniciando el contador 
        minutos = minutos;
        segundos = segundos;                    
        mins = 0;
        segs = 0;
    }   else if( segs === 59 ) {   // Manejo de los segundos y minutos.
        
        segs = 0;
        mins++;
        console.log(mins)
        
    } else {
        // Sumando los segundos.
        segs++
    }

    strTime(60, 0, mins, segs );
}

// Función que lleva el manejo del tiempo.
function tiempoInterval() {
    // Cuando el contador llegue a 0...
    if(mins === 0 && segs === 0) {

        clearInterval( intervalo ); // Limpiando el intervalo.

        timer.classList.add("timerEnd"); // Animación de cuando el timer llegó a 0.
        
        // Cambiando el icono del boton a Play.
        start.children[0].classList.remove("fa-pause-circle"); 
        start.children[0].classList.add("fa-play-circle");
        
        final.play(); // Sonido final.
        
        // Se elimina la clase de la animación
        final.addEventListener("ended", ()=>{
            timer.classList.remove("timerEnd")
        });
        
        // Reiniciando el contador 
        minutos = minutos;
        segundos = segundos;                    
        mins = minutos;
        segs = segundos;
        
    } else if( segs === 0 ) {   // Manejo de los segundos y minutos.
        
        segs = 60;
        mins--;
        
    } else {
        // Restando los segundos.
        segs--;
        segs = segs === -1? 0:segs;
    }
    
    // Insertando el texto en el div del contador y poniendo parte grafica.
    strTime( minutos, segundos, mins, segs );
}

// Función que cambia el tiempo total y reimprime el timer.
function cambiaTiempo (newMins, newSegs) {

    minutos = newMins;
    segundos = newSegs;
    mins = minutos;
    segs = segundos;
    strTime(minutos, segundos);

}

strTime(minutos, segundos); //Inicializacion del timer y el circulo de progreso.

// Botones
let controles = document.getElementById("controls");
let start = document.getElementById("start");

/* EVENTOS de controles.
---------------------------------------------------------------------------------*/
controles.addEventListener("click", (evento) => {

    // Constante que guarda el estado de los botones (-1 si no fue tocado)
    const ControlBtn = [
        evento.target.className.indexOf("lssMins"),
        evento.target.className.indexOf("start"), 
        evento.target.className.indexOf("addMins")
    ];
    
    // Evento boton inicio/pausa.
    if ( ControlBtn[1] !== -1 ) {

        let iconClasses = start.children[0].classList; //Obtiene las clases del botón.

        // Condicional para determinar play y pause del interval.
        if( iconClasses.contains("fa-play-circle") ) {

            // Cambiando el icono del botón a Pausar.
            start.children[0].classList.add("fa-pause-circle"); 
            start.children[0].classList.remove("fa-play-circle");

            // Intervalo del que depende TODO EL TIMER.
            // intervalo = setInterval( tiempoInterval ,1000 );
            intervalo = setInterval(tiempoStopwatch, 1000);

        } else if ( iconClasses.contains("fa-pause-circle") ){

            // Limpiando el intervalo para la pausa.
            clearInterval( intervalo );

            // Cambiando el icono del boton a Play.
            start.children[0].classList.remove("fa-pause-circle"); 
            start.children[0].classList.add("fa-play-circle");

        }

    } else if( ControlBtn[2] != -1 ) { // Evento boton de añadir minutos

        minutos += 10; // Añadiendo 10 minutos a variable de control del tiempo.  
        mins += 10; // Añadiendo 10 minutos al timer.
        
        // Insertando el texto en el div del contador y poniendo parte grafica.
        strTime( minutos, segundos, mins, segs );
    
    } else if( ControlBtn[0] != -1 ) { // Evento boton de quitar minutos

        minutos = mins>=5? minutos - 5:minutos; // Restando 5 minutos a variable de control del tiempo.
        mins = mins>=5? mins - 5:mins; // Restando 5 minutos al timer.  
        
        // Insertando el texto en el div del contador y poniendo parte grafica.
        strTime( minutos, segundos, mins, segs );
    
    }
    
});

/* EVENTOS de modal.
---------------------------------------------------------------------------------*/
const modalCont = document.getElementById('modalConfig');
const modal = document.getElementsByClassName('modalWindow')[0]; 

const settingsBtn = document.getElementById("settings");

settingsBtn.addEventListener('click', ()=>{
    modalCont.style.display = 'block';
});

modal.addEventListener('click', (evento) => {
    
    const closeClick = (evento.target.classList.contains('btn-close') || evento.target.classList.contains('fa-times-circle')); // clic icono o btn = true
    
    if  (closeClick){ // Si presiona en cerrar

      modalCont.style.display = 'none';  
      
    } else if (evento.target.id === 'aceptar') { // Si presiona en aceptar

        const minutos = parseInt(document.getElementsByClassName('inputTime')[0].value);
        const segundos = parseInt(document.getElementsByClassName('inputTime')[1].value);
        
        const nanString = (typeof minutos === "number" || typeof segundos === "number") && (segundos !== NaN && minutos !== NaN) && (segundos <= 60 && segundos >= 0 && minutos >= 0);

        if(nanString) { // Validación de no vacío y no letras
            cambiaTiempo(minutos, segundos);
        }

        // Reiniciando el input y quitando el modal
        document.getElementsByClassName('inputTime')[0].value = "";
        document.getElementsByClassName('inputTime')[1].value = "";
        modalCont.style.display = 'none';

    } 
});
