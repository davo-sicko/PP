import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import api, { errorMessage } from '../api/axios';
import AuthLayout from '../components/auth/AuthLayout';

export default function LoginPage() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();
  const setAuth = useAuthStore(state => state.setAuth);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  async function onSubmit(data) {
    try { setServerError(''); const response = await api.post('/auth/login', data); setAuth(response.data); navigate('/'); }
    catch (error) { setServerError(errorMessage(error)); }
  }
  return <AuthLayout title="С возвращением" description="Войди, чтобы продолжить общение." footer={<>Нет аккаунта? <Link to="/register">Зарегистрироваться</Link></>}>
    <form className="auth-form" onSubmit={handleSubmit(onSubmit)}>
      {serverError && <p className="auth-error" role="alert">{serverError}</p>}
      <label>Email или никнейм<input autoComplete="username" placeholder="user@example.com" {...register('login', { required: 'Введите email или никнейм' })} />{errors.login && <small>{errors.login.message}</small>}</label>
      <label>Пароль<input type="password" autoComplete="current-password" placeholder="Введите пароль" {...register('password', { required: 'Введите пароль' })} />{errors.password && <small>{errors.password.message}</small>}</label>
      <button className="auth-submit" disabled={isSubmitting}>{isSubmitting ? 'Входим…' : <>Войти <ArrowRight size={19} /></>}</button>
    </form>
  </AuthLayout>;
}
