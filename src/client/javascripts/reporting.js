import { DatePicker } from '@ministryofjustice/frontend'
import Chart from 'chart.js/auto'

const hideTables = () => {
  const tables = document.querySelectorAll('table')
  tables.forEach((table) => {
    const parent = table.parentElement
    parent.hidden = true
  })
}

const initDatePickers = () => {
  const datePickers = document.querySelectorAll(
    '[data-module="moj-date-picker"]'
  )

  datePickers.forEach((input) => new DatePicker(input))
}

const getJSON = (id) => JSON.parse(document.getElementById(id).textContent)

const initCharts = () => {
  const labels = getJSON('chart-labels')
  const charts = ['matches', 'releases', 'clearanceRequests', 'notifications']
  const dataOptions = { cubicInterpolationMode: 'monotone' }

  charts.forEach((chart) => {
    const datasets = getJSON(`${chart}-data`)
    const element = document.getElementById(chart)
    new Chart(element, {
      type: 'line',
      data: {
        labels,
        datasets: datasets.map((dataset) => ({ ...dataset, ...dataOptions }))
      },
      options: {
        elements: {
          point: {
            hitRadius: 6,
            hoverRadius: 5
          }
        },
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            displayColors: false,
            backgroundColor: '#fff',
            borderColor: '#ccc',
            borderWidth: 1,
            titleColor: '#0b0c0c',
            bodyColor: '#0b0c0c',
            titleFont: {
              size: 14
            },
            bodyFont: {
              size: 14
            },
            padding: 12,
            boxPadding: 6
          }
        },
        scales: {
          x: {
            title: {
              display: true,
              text: 'Time'
            }
          },
          y: {
            beginAtZero: true,
            title: {
              display: true,
              text: 'Volume'
            },
            ticks: {
              precision: 0
            }
          }
        }
      }
    })
  })
}

const initReporting = () => {
  initDatePickers()

  if (document.getElementById('chart-labels')) {
    hideTables()
    initCharts()
  }
}

window.BTMS = window.BTMS || {}
window.BTMS.initReporting = initReporting
