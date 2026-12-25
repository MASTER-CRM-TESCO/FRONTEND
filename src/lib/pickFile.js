// Open the native file picker and hand the chosen File to a callback.
// Used to make "Upload File" buttons do real work (capture the file, then
// record its metadata on the backend) instead of only showing a toast.
export function pickFile(onPick, accept = '') {
  const input = document.createElement('input')
  input.type = 'file'
  if (accept) input.accept = accept
  input.style.display = 'none'
  input.onchange = () => {
    const file = input.files && input.files[0]
    if (file) onPick(file)
    input.remove()
  }
  document.body.appendChild(input)
  input.click()
}
