"use client"
import React, { useEffect, useState, useCallback } from 'react'
import { FaEye, FaRegEyeSlash } from 'react-icons/fa';
import Input from '../Ui/input';
import { useTiktokConnection } from '@/hooks/UseTiktokConnection';

interface GroqModel {
  id: string;
  object: string;
  created: number;
  owned_by: string;
  active: boolean;
  context_window: number;
}

function ApiKey() {
  const { SetUserConnection, UserConncetion } = useTiktokConnection();
  const [show, setShow] = useState(false)
  const [models, setModels] = useState<GroqModel[]>([])
  const [isLoadingModels, setIsLoadingModels] = useState(false)
  const [modelError, setModelError] = useState("")

  const fetchModels = useCallback(async (apikey: string) => {
    if (!apikey || apikey.trim().length < 10) {
      setModels([])
      setModelError("")
      return
    }

    setIsLoadingModels(true)
    setModelError("")

    try {
      const response = await fetch("https://api.groq.com/openai/v1/models", {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${apikey}`,
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        throw new Error(response.status === 401 ? "Invalid API key" : `Failed to fetch models (${response.status})`)
      }

      const data = await response.json()
      const nonTextPrefixes = ["whisper", "distil-whisper", "llama-guard"]
      const activeModels = (data.data || [])
        .filter((m: GroqModel) => m.active && !nonTextPrefixes.some(p => m.id.startsWith(p)))
        .sort((a: GroqModel, b: GroqModel) => a.id.localeCompare(b.id))

      setModels(activeModels)
    } catch (err: any) {
      setModelError(err.message || "Failed to fetch models")
      setModels([])
    } finally {
      setIsLoadingModels(false)
    }
  }, [])

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      fetchModels(UserConncetion.apikey)
    }, 500)

    return () => clearTimeout(debounceTimer)
  }, [UserConncetion.apikey, fetchModels])


  return (
    <div className=' w-full p-3 text-gray-700'>
      <div className='my-4'>
        <h1 className='text-base mb-1 '>Groq AI </h1>
        <div className='relative flex items-center'>
          <Input
            type={`${show ? "text" : "password"}`}
            Inputsize={"sm"}
            value={UserConncetion.apikey}
            onChange={e => SetUserConnection({ ...UserConncetion, apikey: e.target.value })}
            className='flex-grow text-gray-700  w-full '
            placeholder='Enter Groq Api key!!' />
          <div className='absolute right-2' onClick={() => setShow(!show)}>
            {show ?
              <FaEye />
              :
              <FaRegEyeSlash />
            }
          </div>
        </div>
        <select
          onChange={e => SetUserConnection({ ...UserConncetion, model: e.target.value })}
          value={UserConncetion.model || "Select Model"}
          className="select border-2 border-black bg-white max-md:text-xs w-full mt-2"
          disabled={isLoadingModels}
        >
          <option disabled value="Select Model">
            {isLoadingModels ? "Loading models..." : modelError ? modelError : "Select Model"}
          </option>
          {models.map((model) => (
            <option key={model.id} value={model.id}>
              {model.id} ({model.owned_by} — {model.context_window.toLocaleString()} ctx)
            </option>
          ))}
        </select>
        {modelError && (
          <p className="text-red-500 text-xs mt-1">{modelError}</p>
        )}
      </div>

    </div>
  )
}
// 
export default ApiKey