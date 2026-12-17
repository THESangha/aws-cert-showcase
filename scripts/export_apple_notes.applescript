property sourceAccountName : "iCloud"
property sourceFolderName : "Blog Publishing"

on run
	set supportPath to (POSIX path of (path to home folder)) & "Library/Application Support/SangharshPublisher"
	set runsPath to supportPath & "/runs"
	set runId to do shell script "uuidgen"
	set runPath to runsPath & "/" & runId
	do shell script "mkdir -p " & quoted form of runPath

	tell application "Notes"
		set sourceFolder to folder sourceFolderName of account sourceAccountName
		set sourceNotes to every note of sourceFolder
		repeat with noteIndex from 1 to count of sourceNotes
			set currentNote to item noteIndex of sourceNotes
			set notePath to runPath & "/note-" & noteIndex
			do shell script "mkdir -p " & quoted form of notePath
			my writeUtf8(name of currentNote as text, notePath & "/title.txt")
			my writeUtf8(id of currentNote as text, notePath & "/note-id.txt")
			my writeUtf8(body of currentNote as text, notePath & "/body.html")
		end repeat
	end tell

	return runPath
end run

on writeUtf8(valueToWrite, filePath)
	set fileHandle to open for access POSIX file filePath with write permission
	try
		set eof fileHandle to 0
		write valueToWrite to fileHandle as «class utf8»
		close access fileHandle
	on error errorMessage number errorNumber
		try
			close access fileHandle
		end try
		error errorMessage number errorNumber
	end try
end writeUtf8
