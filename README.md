# NextGen Workflow System - Prototype

A web-based prototype for managing editorial content workflow across multiple media formats with visual Kanban-style status tracking.

## Features

### Core Functionality
- **Multi-format Support**: Articles, Videos, Podcasts, Image Galleries
- **Visual Workflow**: 7-stage Kanban board (Commissioned → Published)
- **Drag & Drop**: Move content between workflow states
- **Content Management**: Create, edit, and delete content items
- **Real-time Updates**: Dynamic status tracking and notifications

### Workflow States
1. **Commissioned** - Content assigned but not started
2. **Writers** - Initial version submitted
3. **Subs** - Under editorial review
4. **Revisions Needed** - Returned for changes
5. **Revised** - Content approved for publication
6. **Scheduled** - Queued for publication
7. **Published** - Live content

### User Interface
- **Responsive Design**: Works on desktop and mobile
- **Filtering**: By format, assignee, and search terms
- **Priority Indicators**: Visual priority markers (High/Medium/Low)
- **Deadline Tracking**: Color-coded deadline warnings
- **Clean Dashboard**: Minimal, intuitive interface

## Getting Started

### Prerequisites
- Modern web browser (Chrome, Firefox, Safari, Edge)
- Python 3 (for local development server)

### Installation
1. Clone or download the project files
2. Navigate to the project directory
3. Start the development server:
   ```bash
   npm start
   # or
   python3 -m http.server 8000
   ```
4. Open `http://localhost:8000` in your browser

### File Structure
```
prototype/
├── index.html          # Main application HTML
├── styles.css          # Application styling
├── script.js           # Core functionality and interactions
├── package.json        # Project configuration
└── README.md          # This file
```

## Usage

### Adding Content
1. Click the "+ Add Content" button
2. Fill in the required fields (Title, Format, Assignee)
3. Add format-specific details (word count, duration, etc.)
4. Set deadline and priority
5. Click "Create Content"

### Managing Workflow
- **Move Content**: Drag cards between columns to update status
- **Filter View**: Use dropdowns and search to find specific content
- **Edit/Delete**: Use card action buttons for content management

### Content Types

#### Article
- Target word count
- Category/section
- SEO requirements

#### Video
- Target duration
- Talent/host information
- Production requirements

#### Podcast
- Episode duration
- Guest information
- Recording details

#### Image Gallery
- Target image count
- Theme/topic
- Collection details

## Sample Data

The prototype includes sample content to demonstrate all features:
- Climate Change Impact Report (Article, Writers)
- Tech CEO Interview (Video, Writers)  
- Weekly News Roundup (Podcast, Subs)
- Summer Festival Photos (Image Gallery, Commissioned)
- Local Election Preview (Article, Revisions Needed)
- Restaurant Review (Article, Published)

## Browser Compatibility

- Chrome 70+
- Firefox 65+
- Safari 12+
- Edge 79+

## Technical Implementation

### Frontend Technologies
- **HTML5**: Semantic structure and accessibility
- **CSS3**: Modern styling with Flexbox and animations
- **Vanilla JavaScript**: No external dependencies
- **Drag & Drop API**: Native browser drag-and-drop support

### Key Features
- **Local Storage**: Data persistence across sessions
- **Responsive Design**: Mobile-first approach
- **Accessibility**: WCAG 2.1 compliance
- **Performance**: Optimized rendering and interactions

## Customization

### Adding New Workflow States
1. Update HTML structure in `index.html`
2. Add corresponding CSS styles in `styles.css`
3. Update JavaScript status array in `script.js`

### Adding New Content Types
1. Add option to format select in HTML
2. Create format-specific form fields
3. Update JavaScript form handling
4. Add corresponding CSS styling

### Modifying Sample Data
Edit the `loadSampleData()` method in `script.js` to customize initial content.

## Future Enhancements

### Phase 2 Features
- User authentication and permissions
- Real-time collaboration
- Email notifications
- Calendar integration
- Advanced reporting and analytics

### Technical Improvements
- Backend API integration
- Database persistence
- WebSocket real-time updates
- Progressive Web App (PWA) capabilities
- Advanced search and filtering

## Support

For questions or issues:
1. Check browser console for error messages
2. Ensure JavaScript is enabled
3. Verify all files are properly served
4. Test in different browsers for compatibility

## License

MIT License - See LICENSE file for details