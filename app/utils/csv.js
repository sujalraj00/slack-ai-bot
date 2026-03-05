function jsonToCSV(jsonData) {
    if (!jsonData || !jsonData.length) {
        return '';
    }

    const headers = Object.keys(jsonData[0]);
    const csvRows = [];

    // Add headers
    csvRows.push(headers.map(header => escapeCSVValue(header)).join(','));

    // Add rows
    for (const row of jsonData) {
        const values = headers.map(header => {
            const val = row[header];
            return escapeCSVValue(val);
        });
        csvRows.push(values.join(','));
    }

    return csvRows.join('\n');
}

function escapeCSVValue(value) {
    if (value === null || value === undefined) {
        return '""';
    }

    // Convert dates to ISO string
    if (value instanceof Date) {
        value = value.toISOString();
    }

    const stringValue = String(value);

    // Escape basic chars
    if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
        // Double quotes are escaped as "" in CSV
        const escapedValue = stringValue.replace(/"/g, '""');
        return `"${escapedValue}"`;
    }

    return stringValue;
}

module.exports = {
    jsonToCSV
};
