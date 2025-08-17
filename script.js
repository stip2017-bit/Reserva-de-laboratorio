document.addEventListener('DOMContentLoaded', function () {
    const reservationForm = document.getElementById('reservation-form');
    const calendarEl = document.getElementById('calendar');
    const monthNameEl = document.getElementById('month-name');
    const prevMonthBtn = document.getElementById('prev-month');
    const nextMonthBtn = document.getElementById('next-month');
    const prevYearBtn = document.getElementById('prev-year');
    const nextYearBtn = document.getElementById('next-year');
    const startTimeSelect = document.getElementById('start-time');
    const endTimeSelect = document.getElementById('end-time');

    let selectedDate = null;
    let currentMonth = new Date().getMonth();
    let currentYear = new Date().getFullYear();
    let reservations = [];

    function saveReservations() {
        localStorage.setItem('reservations', JSON.stringify(reservations));
    }

    function loadReservations() {
        const savedReservations = localStorage.getItem('reservations');
        if (savedReservations) {
            reservations = JSON.parse(savedReservations);
        }
    }

    function initialize() {
        loadReservations();
        clearOldReservations();
        renderCalendar(currentMonth, currentYear);
        renderReservations();
        populateTimeSelects();
    }

    function clearOldReservations() {
        const today = new Date();
        const currentMonth = today.getMonth();
        reservations = reservations.filter(res => {
            const resDate = new Date(res.date);
            return resDate.getMonth() >= currentMonth;
        });
        saveReservations();
    }

    function populateTimeSelects() {
        for (let i = 7; i <= 22; i++) {
            const hour = i.toString().padStart(2, '0') + ':00';
            const option1 = new Option(hour, hour);
            const option2 = new Option(hour, hour);
            startTimeSelect.add(option1);
            endTimeSelect.add(option2);
        }
    }

    function renderCalendar(month, year) {
        monthNameEl.textContent = new Date(year, month).toLocaleString('es-ES', { month: 'long', year: 'numeric' });
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        let html = '<table>';
        html += '<tr><th>D</th><th>L</th><th>M</th><th>M</th><th>J</th><th>V</th><th>S</th></tr>';
        let date = 1;
        for (let i = 0; i < 6; i++) {
            html += '<tr>';
            for (let j = 0; j < 7; j++) {
                if (i === 0 && j < firstDay.getDay()) {
                    html += '<td></td>';
                } else if (date > lastDay.getDate()) {
                    break;
                } else {
                    const currentDate = new Date(year, month, date);
                    const dateString = currentDate.toISOString().slice(0, 10);
                    let className = 'calendar-day';
                    if (selectedDate === dateString) {
                        className += ' selected';
                    }
                    const hasReservation = reservations.some(res => res.date === dateString);
                    if (hasReservation) {
                        className += ' reserved-day';
                    }
                    html += `<td class="${className}" data-date="${dateString}">${date}</td>`;
                    date++;
                }
            }
            html += '</tr>';
        }
        html += '</table>';
        calendarEl.innerHTML = html;
        calendarEl.querySelectorAll('.calendar-day').forEach(day => {
            day.addEventListener('click', () => {
                selectedDate = day.dataset.date;
                updateAvailableTimes(selectedDate);
                renderCalendar(currentMonth, currentYear);
            });
        });
    }

    function updateAvailableTimes(date) {
        const reservedTimes = reservations.filter(res => res.date === date);
        const allTimes = Array.from(startTimeSelect.options);
        const allEndTimes = Array.from(endTimeSelect.options);

        allTimes.forEach(option => {
            option.disabled = false;
        });

        allEndTimes.forEach(option => {
            option.disabled = false;
        });

        reservedTimes.forEach(res => {
            const startIndex = allTimes.findIndex(option => option.value === res.startTime);
            const endIndex = allTimes.findIndex(option => option.value === res.endTime);

            for (let i = startIndex; i < endIndex; i++) {
                allTimes[i].disabled = true;
                allEndTimes[i].disabled = true;
            }
        });
    }

    startTimeSelect.addEventListener('change', () => {
        const selectedStartTime = startTimeSelect.value;
        const allEndTimes = Array.from(endTimeSelect.options);
        allEndTimes.forEach(option => {
            option.disabled = option.value <= selectedStartTime;
        });
    });

    prevMonthBtn.addEventListener('click', () => {
        currentMonth--;
        if (currentMonth < 0) {
            currentMonth = 11;
            currentYear--;
        }
        clearOldReservations();
        renderCalendar(currentMonth, currentYear);
        renderReservations();
    });

    nextMonthBtn.addEventListener('click', () => {
        currentMonth++;
        if (currentMonth > 11) {
            currentMonth = 0;
            currentYear++;
        }
        clearOldReservations();
        renderCalendar(currentMonth, currentYear);
        renderReservations();
    });

    prevYearBtn.addEventListener('click', () => {
        currentYear--;
        renderCalendar(currentMonth, currentYear);
        renderReservations();
    });

    nextYearBtn.addEventListener('click', () => {
        currentYear++;
        renderCalendar(currentMonth, currentYear);
        renderReservations();
    });

    reservationForm.addEventListener('submit', function (event) {
        event.preventDefault();
        const name = document.getElementById('name').value;
        const program = document.getElementById('program').value;
        const startTime = startTimeSelect.value;
        const endTime = endTimeSelect.value;

        if (!selectedDate) {
            alert('Por favor, seleccione una fecha del calendario.');
            return;
        }

        if (new Date(`${selectedDate}T${endTime}`) <= new Date(`${selectedDate}T${startTime}`)) {
            alert('La hora de finalización debe ser posterior a la hora de inicio.');
            return;
        }

        const isConflict = reservations.some(res => {
            if (res.date !== selectedDate) return false;
            const existingStart = new Date(`${res.date}T${res.startTime}`);
            const existingEnd = new Date(`${res.date}T${res.endTime}`);
            const newStart = new Date(`${selectedDate}T${startTime}`);
            const newEnd = new Date(`${selectedDate}T${endTime}`);
            return (newStart < existingEnd && newEnd > existingStart);
        });

        if (isConflict) {
            alert('El horario seleccionado entra en conflicto con una reserva existente.');
            return;
        }

        reservations.push({ id: Date.now(), name, program, date: selectedDate, startTime, endTime });
        saveReservations();
        alert('Reserva realizada con éxito');
        selectedDate = null;
        renderCalendar(currentMonth, currentYear);
        reservationForm.reset();
        renderReservations();
        updateAvailableTimes(null);
    });

    function renderReservations() {
        const reservationsList = document.getElementById('reservations-list');
        reservationsList.innerHTML = '';
        const filteredReservations = reservations.filter(res => {
            const resDate = new Date(res.date);
            return resDate.getMonth() === currentMonth && resDate.getFullYear() === currentYear;
        });

        filteredReservations.forEach(res => {
            const li = document.createElement('li');
            li.innerHTML = `<span>Fecha: ${res.date}<br>Hora: ${res.startTime} - ${res.endTime}<br>Docente: ${res.name}<br>Programa: ${res.program}</span><button class="cancel-btn" data-id="${res.id}">Cancelar</button>`;
            reservationsList.appendChild(li);
        });

        reservationsList.querySelectorAll('.cancel-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = parseInt(btn.dataset.id);
                reservations = reservations.filter(res => res.id !== id);
                saveReservations();
                renderReservations();
                updateAvailableTimes(selectedDate);
            });
        });
    }

    initialize();
});
