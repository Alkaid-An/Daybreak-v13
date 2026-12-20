'use client'
import { createContext, useContext } from 'react'
import { volumes, type Volume } from './volumes'
export const CaseContext = createContext<Volume>(502)
export const useVolume = () => volumes[useContext(CaseContext)]
