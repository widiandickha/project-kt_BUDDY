-- Mengekspor dokumen ke PDF dengan Microsoft Office.
--   .docx: daftar isi/tabel/gambar diperbarui dulu dengan Word, lalu disimpan dan diekspor.
--   .pptx: diekspor dengan PowerPoint.
-- Pemakaian: osascript scripts/export_pdf.applescript /path/absolut/berkas.docx|.pptx /path/absolut/berkas.pdf
-- Word dan PowerPoint di-sandbox: taruh berkas di ~/Library/Containers/com.microsoft.<App>/Data/tmp/.
on run argv
	set srcPath to item 1 of argv
	set pdfPath to item 2 of argv
	if srcPath ends with ".pptx" then
		tell application "Microsoft PowerPoint"
			with timeout of 600 seconds
				open (POSIX file srcPath)
				set p to active presentation
				save p in (POSIX file pdfPath) as save as PDF
			end timeout
		end tell
		-- PowerPoint menulis PDF di latar belakang: tunggu sampai ukurannya stabil sebelum menutup
		set lastSize to -1
		repeat 120 times
			delay 1
			try
				set nowSize to size of (info for (POSIX file pdfPath))
				if nowSize > 0 and nowSize = lastSize then exit repeat
				set lastSize to nowSize
			end try
		end repeat
		tell application "Microsoft PowerPoint" to close active presentation saving no
		return "ok"
	end if
	tell application "Microsoft Word"
		with timeout of 600 seconds
			open (POSIX file srcPath)
			set d to active document
			-- dua kali: panjang daftar isi mengubah nomor halaman bagian depan
			repeat 2 times
				repeat with i from 1 to (count of tables of contents of d)
					update (table of contents i of d)
				end repeat
			end repeat
			save d
			save as d file name pdfPath file format format PDF
			close d saving no
		end timeout
	end tell
	return "ok"
end run
