import Plotly from 'plotly.js-dist-min';
import createPlotlyComponent from 'react-plotly.js/factory';

const factory = createPlotlyComponent?.default || createPlotlyComponent;
const Plot = factory(Plotly);

export default Plot;
