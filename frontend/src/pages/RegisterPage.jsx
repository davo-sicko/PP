import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { validateEmail, validatePhone, validateUsername, validatePassword } from '../utils/validation';
import api, { errorMessage } from '../api/axios';
import AuthLayout from '../components/auth/AuthLayout';

export default function RegisterPage() {
  const { register, handleSubmit, control, formState: { errors, isSubmitting } } = useForm();
  const password = useWatch({ control, name: 'password' });
  const setAuth = useAuthStore(state => state.setAuth);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  async function onSubmit(data) {
    try { setServerError(''); const response = await api.post('/auth/register', data); setAuth(response.data); navigate('/'); }
    catch (error) { setServerError(errorMessage(error)); }
  }
  return <AuthLayout title="Создай аккаунт" description="Собери своё пространство в LOCO." footer={<>Уже есть аккаунт? <Link to="/login">Войти</Link></>}>
    <form className="auth-form auth-register-form" onSubmit={handleSubmit(onSubmit)}>
      {serverError && <p className="auth-error" role="alert">{serverError}</p>}
      <div className="auth-field-pair">
        <label>Имя<input autoComplete="name" placeholder="Твоё имя" {...register('displayName', { required: 'Введите имя' })} />{errors.displayName && <small>{errors.displayName.message}</small>}</label>
        <label>Никнейм<input autoComplete="username" placeholder="username" {...register('username', { required: 'Введите никнейм', validate: validateUsername })} />{errors.username && <small>{errors.username.message || 'Неверный формат'}</small>}</label>
      </div>
      <label>Email<input type="email" autoComplete="email" placeholder="user@example.com" {...register('email', { required: 'Введите email', validate: validateEmail })} />{errors.email && <small>{errors.email.message || 'Неверный формат'}</small>}</label>
      <div className="auth-field-pair">
        <label>Телефон<input type="tel" autoComplete="tel" placeholder="+79991234567" {...register('phone', { required: 'Введите телефон', validate: validatePhone })} />{errors.phone && <small>{errors.phone.message || 'Неверный формат'}</small>}</label>
        <label>Дата рождения<input type="date" {...register('birthDate', { required: 'Укажи дату' })} />{errors.birthDate && <small>{errors.birthDate.message}</small>}</label>
      </div>
      <div className="auth-field-pair">
        <label>Пароль<input type="password" autoComplete="new-password" placeholder="Не меньше 8 символов" {...register('password', { required: 'Введите пароль', validate: validatePassword })} />{errors.password && <small>{errors.password.message || 'Проверь пароль'}</small>}</label>
        <label>Повтори пароль<input type="password" autoComplete="new-password" placeholder="Повтори пароль" {...register('passwordConfirm', { required: 'Повтори пароль', validate: value => value === password || 'Пароли не совпадают' })} />{errors.passwordConfirm && <small>{errors.passwordConfirm.message}</small>}</label>
      </div>
      <button className="auth-submit" disabled={isSubmitting}>{isSubmitting ? 'Создаём аккаунт…' : <>Зарегистрироваться <ArrowRight size={19} /></>}</button>
    </form>
  </AuthLayout>;
}
