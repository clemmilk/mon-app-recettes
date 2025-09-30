import React from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import HomePage from './pages/HomePage'
import AddRecipePage from './pages/AddRecipePage'
import ShoppingListPage from './pages/ShoppingListPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/add" element={<AddRecipePage />} />
        <Route path="/courses" element={<ShoppingListPage />} />
      </Routes>
    </BrowserRouter>
  )
}
