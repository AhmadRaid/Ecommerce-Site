// import React from "react";
import PropTypes from "prop-types";
import { Navigate, useLocation } from "react-router-dom";

function CheckAuth({ isAuthenticated, user, children }) {
  const location = useLocation();

  console.log(location.pathname, isAuthenticated);

  // إذا المستخدم غير مصادق ويريد الدخول على الصفحة الرئيسية
  if (location.pathname === "/") {
    if (!isAuthenticated) {
      return <Navigate to="/auth/login" />;
    } else {
      if (user?.role === "admin") {
        return <Navigate to="/admin/dashboard" />;
      } else {
        return <Navigate to="/shop/home" />;
      }
    }
  }

  // حماية الصفحات الأخرى للمستخدم غير المصادق
  if (
    !isAuthenticated &&
    !(
      location.pathname.startsWith("/auth/login") ||
      location.pathname.startsWith("/auth/register")
    )
  ) {
    return <Navigate to="/auth/login" />;
  }

  // إذا المستخدم مصادق ويحاول الدخول لصفحة تسجيل الدخول أو التسجيل
  if (
    isAuthenticated &&
    (location.pathname.startsWith("/auth/login") ||
      location.pathname.startsWith("/auth/register"))
  ) {
    if (user?.role === "admin") {
      return <Navigate to="/admin/dashboard" />;
    } else {
      return <Navigate to="/shop/home" />;
    }
  }

  // إذا المستخدم مصادق ولكنه ليس أدمن ويحاول الوصول لصفحة أدمن
  if (
    isAuthenticated &&
    user?.role !== "admin" &&
    location.pathname.startsWith("/admin")
  ) {
    return <Navigate to="/unauth-page" />;
  }

  // إذا المستخدم أدمن ويحاول الدخول لصفحة shop
  if (
    isAuthenticated &&
    user?.role === "admin" &&
    location.pathname.startsWith("/shop")
  ) {
    return <Navigate to="/admin/dashboard" />;
  }

  // السماح بالوصول للصفحة المطلوبة
  return <>{children}</>;
}

// تعريف أنواع الـ Props
CheckAuth.propTypes = {
  isAuthenticated: PropTypes.bool.isRequired,
  user: PropTypes.shape({
    role: PropTypes.string,
  }),
  children: PropTypes.node,
};

export default CheckAuth;
