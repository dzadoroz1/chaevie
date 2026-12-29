import React, { useState, useEffect, useCallback } from 'react';
import supabase from './supabase'; // импортируем Supabase
import './App.css'; // Подключаем CSS

const App = () => {
  const [tips, setTips] = useState([]);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [totalAmount, setTotalAmount] = useState(0); // Общая сумма чаевых
  const [averagePerDay, setAveragePerDay] = useState(0); // Средняя сумма чаевых в день

  // Функция для расчета средней суммы чаевых в день
  const calculateAveragePerDay = useCallback((tipsData) => {
    if (tipsData.length === 0) {
      setAveragePerDay(0);
      return;
    }

    // Группируем чаевые по дням
    const tipsByDay = {};
    tipsData.forEach(tip => {
      const day = tip.date;
      if (!tipsByDay[day]) {
        tipsByDay[day] = 0;
      }
      tipsByDay[day] += tip.amount;
    });

    // Считаем общую сумму и количество дней
    const totalSum = Object.values(tipsByDay).reduce((sum, amount) => sum + amount, 0);
    const numberOfDays = Object.keys(tipsByDay).length;

    // Вычисляем среднюю сумму в день
    const average = numberOfDays > 0 ? totalSum / numberOfDays : 0;
    setAveragePerDay(average);
  }, []);

  // Функция для загрузки всех записей из базы данных
  const loadTips = useCallback(async (start = '', end = '') => {
    let query = supabase.from('chaevie_data').select('*').order('date', { ascending: false });

    if (start && end) {
      query = query.gte('date', start).lte('date', end);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Ошибка загрузки данных:', error);
    } else {
      setTips(data);
      // Подсчитываем общую сумму
      const total = data.reduce((sum, tip) => sum + tip.amount, 0);
      setTotalAmount(total);

      // Подсчитываем среднюю сумму в день
      calculateAveragePerDay(data);
    }
  }, [calculateAveragePerDay]);

  useEffect(() => {
    loadTips(); // Загружаем все записи при монтировании компонента
  }, [loadTips]);

  const addTip = async () => {
    if (!amount || !date) {
      alert('Пожалуйста, заполните все поля!');
      return;
    }

    const { error } = await supabase
      .from('chaevie_data')
      .insert([
        { amount: parseFloat(amount), date: date },
      ]);

    if (error) {
      console.error('Ошибка добавления записи:', error);
    } else {
      setAmount('');
      setDate('');
      loadTips(); // Обновляем список после добавления
    }
  };

  // Функция для удаления записи с подтверждением
  const deleteTip = async (id) => {
    const confirmed = window.confirm('Вы уверены, что хотите удалить эту запись?');

    if (confirmed) {
      const { error } = await supabase.from('chaevie_data').delete().eq('id', id);

      if (error) {
        console.error('Ошибка удаления записи:', error);
      } else {
        loadTips(); // Обновляем список после удаления
      }
    }
  };

  // Функция для применения фильтра по датам
  const applyFilter = () => {
    if (startDate && endDate) {
      loadTips(startDate, endDate); // Загружаем записи по фильтру
    }
  };

  // Функция для сброса фильтра
  const resetFilter = () => {
    setStartDate('');
    setEndDate('');
    loadTips(); // Загружаем все записи без фильтрации
  };

  // Функция для форматирования даты в dd.mm.yyyy
  const formatDate = (date) => {
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0'); // Месяцы с 0
    const year = d.getFullYear();
    return `${day}.${month}.${year}`;
  };

  // Получаем дату первой и последней записи
  const getFirstAndLastDate = () => {
    if (tips.length === 0) return { first: '', last: '' };

    const firstDate = tips[tips.length - 1].date;
    const lastDate = tips[0].date;

    return {
      first: formatDate(firstDate),
      last: formatDate(lastDate),
    };
  };

  // Получаем дату первой и последней записи с учетом фильтра
  const getFilteredFirstAndLastDate = () => {
    const filteredTips = tips.filter(tip => {
      return (
        (!startDate || new Date(tip.date) >= new Date(startDate)) &&
        (!endDate || new Date(tip.date) <= new Date(endDate))
      );
    });

    if (filteredTips.length === 0) return { first: '', last: '' };

    const firstDate = filteredTips[filteredTips.length - 1].date;
    const lastDate = filteredTips[0].date;

    return {
      first: formatDate(firstDate),
      last: formatDate(lastDate),
    };
  };

  return (
    <div className="app-container">
      <h1>Привет, Ксения!</h1>

      <div className="form-container">
        <h2>Добавить новую запись</h2>
        <input
          type="number"
          placeholder="Сумма"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="input-amount"
        />
        <input
          type="date"
          placeholder="Дата"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <button type="submit" className="add-btn" onClick={addTip}>Добавить</button>
      </div>

      <div className="filter-container">
        <h2>Фильтровать по дате</h2>
        <div className="date-filter">
          <span className="filter-text">с</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="date-input"
          />
            <span className="filter-text">по</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="date-input"
          />
        </div>
        <div className="filter-buttons">
          <button className="apply-filter" onClick={applyFilter}>Применить фильтр</button>
          <button className="reset-filter" onClick={resetFilter}>Сбросить фильтр</button>
        </div>
      </div>

      {/* Список чаевых теперь можно прокручивать */}
      <div className="tips-list">
        <ul>
          {tips.map((tip) => (
            <li key={tip.id}>
              {formatDate(tip.date)} - {tip.amount} €
              <button className="delete-btn" onClick={() => deleteTip(tip.id)}>Удалить</button>
            </li>
          ))}
        </ul>
      </div>

      <h2>Общая сумма чаевых: {totalAmount} €</h2> {/* Отображаем общую сумму */}

      <h2>Средняя сумма в день: {averagePerDay.toFixed(2)} €</h2> {/* Отображаем среднюю сумму в день */}

      {/* Добавляем дату первой и последней записи */}
      <div className="date-range">
        {startDate || endDate ? (
          <>
            <p>Дата первой записи: {getFilteredFirstAndLastDate().first}</p>
            <p>Дата последней записи: {getFilteredFirstAndLastDate().last}</p>
          </>
        ) : (
          <>
            <p>Дата первой записи: {getFirstAndLastDate().first}</p>
            <p>Дата последней записи: {getFirstAndLastDate().last}</p>
          </>
        )}
      </div>
    </div>
  );
};

export default App;
